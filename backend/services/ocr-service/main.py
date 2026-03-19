import os
import sys
import uuid
import base64
import json
import re
from datetime import datetime
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from dashscope import MultiModalConversation
from pydantic import BaseModel
from typing import List, Optional

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sys.path.insert(0, PROJECT_ROOT)

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.shared.qwen_config import qwen_settings
from backend.database.models_additives import (
    FoodAdditive, AdditiveCategory, Base, 
    RawMaterial, RawMaterialCategory, 
    UnrecognizedIngredient, IngredientType
)

DATABASE_PATH = os.path.join(PROJECT_ROOT, 'foodscan.db')
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

app = FastAPI(title="FoodScan OCR Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

UNRECOGNIZED_FILE = os.path.join(PROJECT_ROOT, "unrecognized_ingredients.json")

class IngredientInfo(BaseModel):
    name: str
    ingredient_type: str = "unknown"
    in_database: bool
    category: Optional[str] = None
    risk_level: Optional[str] = None
    description: Optional[str] = None
    adi_value: Optional[float] = None
    function: Optional[str] = None
    risk_description: Optional[str] = None
    image_url: Optional[str] = None
    calories: Optional[float] = None
    protein: Optional[float] = None
    fat: Optional[float] = None
    carbohydrates: Optional[float] = None
    sugar: Optional[float] = None
    health_benefits: Optional[str] = None
    edible_value: Optional[str] = None

class OCRResponse(BaseModel):
    success: bool
    image_id: str
    ocr_text: str
    ingredients: List[str]
    additives: List[IngredientInfo]
    unrecognized: List[str]

class SearchSuggestion(BaseModel):
    name: str
    ingredient_type: str
    category: Optional[str] = None
    risk_level: Optional[str] = None

class SearchResult(BaseModel):
    name: str
    ingredient_type: str
    in_database: bool
    category: Optional[str] = None
    risk_level: Optional[str] = None
    description: Optional[str] = None
    adi_value: Optional[float] = None
    function: Optional[str] = None
    risk_description: Optional[str] = None
    image_url: Optional[str] = None
    calories: Optional[float] = None
    protein: Optional[float] = None
    fat: Optional[float] = None
    carbohydrates: Optional[float] = None
    sugar: Optional[float] = None
    health_benefits: Optional[str] = None
    edible_value: Optional[str] = None
    relevance_score: float = 0.0

def encode_image_to_base64(image_path: str) -> str:
    with open(image_path, 'rb') as image_file:
        return base64.b64encode(image_file.read()).decode('utf-8')

def parse_json_from_response(text: str) -> dict:
    json_str = text.strip()
    if json_str.startswith("```json"):
        json_str = json_str[7:]
    if json_str.startswith("```"):
        json_str = json_str[3:]
    if json_str.endswith("```"):
        json_str = json_str[:-3]
    return json.loads(json_str.strip())

def traditional_to_simplified(text: str) -> str:
    conv = [
        ('維生素', '维生素'), ('維', '维'),
        ('鹽', '盐'), ('鈉', '钠'), ('鉀', '钾'), ('鈣', '钙'), ('鎂', '镁'),
        ('鐵', '铁'), ('鋅', '锌'), ('銅', '铜'), ('錳', '锰'),
        ('銨粉', '铵粉'), ('碳酸銨', '碳酸铵'), ('碳酸氫', '碳酸氢'),
        ('蘇打', '苏打'), ('小蘇打', '小苏打'),
        ('氫', '氢'),
        ('膨脹劑', '膨胀剂'), ('膨脹', '膨胀'),
        ('可可膏', '可可膏'),
        ('抗氧化劑', '抗氧化剂'),
        ('食用香料', '食用香料'),
        ('卵磷脂', '卵磷脂'), ('大豆卵磷脂', '卵磷脂'),
        ('乳清粉', '乳清粉'), ('奶粉', '奶粉'),
        ('棕櫚', '棕榈'),
        ('食鹽', '食盐'),
        ('植物油', '植物油'),
        ('麵', '面'), ('麪', '面'),
        ('香料', '香料'),
        ('劑', '剂'),
        ('膏', '膏'),
        ('銨', '铵'),
        ('碳', '碳'),
        ('蘇', '苏'),
        ('打', '打'),
        ('鹽', '盐'),
        ('油', '油'),
        ('粉', '粉'),
    ]
    result = text
    for trad, simp in conv:
        result = result.replace(trad, simp)
    return result

def normalize_ingredient(name: str) -> str:
    name = traditional_to_simplified(name)
    name = name.replace('（', '(').replace('）', ')')
    return name

def extract_additives_from_complex(name: str) -> List[str]:
    result = []
    name = normalize_ingredient(name)
    
    prefix_patterns = [
        '食品添加剂', '添加剂', '增味剂', '防腐剂', '抗氧化剂', 
        '色素', '甜味剂', '酸度调节剂', '增稠剂', '乳化剂',
        '膨松剂', '稳定剂', '香料', '调味剂'
    ]
    
    for prefix in prefix_patterns:
        if name.startswith(prefix):
            match = re.search(r'[（(]([^）)]+)[）)]', name)
            if match:
                inner = match.group(1)
                parts = re.split(r'[、,，]', inner)
                for part in parts:
                    part = part.strip()
                    if part and len(part) > 1:
                        result.append(part)
                return result

    if '（' in name or '(' in name:
        match = re.search(r'[（(]([^）)]+)[）)]', name)
        if match:
            inner = match.group(1)
            if '、' in inner or ',' in inner or '，' in inner:
                parts = re.split(r'[、,，]', inner)
                for part in parts:
                    part = part.strip()
                    if part and len(part) > 1:
                        result.append(part)
                if not result:
                    result = [name]
            else:
                result = [name, inner.strip()]
        else:
            result = [name]
    else:
        result = [name]

    return result

def query_additive_from_db(db: Session, ingredient_name: str):
    normalized = normalize_ingredient(ingredient_name)

    additive = db.query(FoodAdditive).filter(
        (FoodAdditive.name == normalized) |
        (FoodAdditive.name_en == normalized)
    ).first()

    if additive:
        return additive

    for additive in db.query(FoodAdditive).all():
        if additive.name in normalized or normalized in additive.name:
            return additive
        if additive.name_en and (additive.name_en.lower() in normalized.lower() or normalized.lower() in additive.name_en.lower()):
            return additive

    return None

def query_raw_material_from_db(db: Session, ingredient_name: str):
    normalized = normalize_ingredient(ingredient_name)

    raw_material = db.query(RawMaterial).filter(
        (RawMaterial.name == normalized) |
        (RawMaterial.name_en == normalized)
    ).first()

    if raw_material:
        return raw_material

    for raw_material in db.query(RawMaterial).all():
        if raw_material.name in normalized or normalized in raw_material.name:
            return raw_material
        if raw_material.name_en and (raw_material.name_en.lower() in normalized.lower() or normalized.lower() in raw_material.name_en.lower()):
            return raw_material
        if raw_material.aliases:
            for alias in raw_material.aliases:
                if alias in normalized or normalized in alias:
                    return raw_material

    return None

def save_unrecognized_ingredient(db: Session, ingredient_name: str, context: str = None):
    normalized = normalize_ingredient(ingredient_name)
    
    existing = db.query(UnrecognizedIngredient).filter(
        UnrecognizedIngredient.name == normalized
    ).first()
    
    if existing:
        existing.occurrence_count += 1
        existing.last_seen = datetime.now()
        if context and not existing.sample_context:
            existing.sample_context = context
    else:
        unrecognized = UnrecognizedIngredient(
            name=normalized,
            occurrence_count=1,
            sample_context=context
        )
        db.add(unrecognized)
    
    db.commit()
    
    try:
        unrecognized_data = []
        if os.path.exists(UNRECOGNIZED_FILE):
            with open(UNRECOGNIZED_FILE, 'r', encoding='utf-8') as f:
                unrecognized_data = json.load(f)
        
        found = False
        for item in unrecognized_data:
            if item['name'] == normalized:
                item['occurrence_count'] += 1
                item['last_seen'] = datetime.now().isoformat()
                found = True
                break
        
        if not found:
            unrecognized_data.append({
                'name': normalized,
                'occurrence_count': 1,
                'first_seen': datetime.now().isoformat(),
                'last_seen': datetime.now().isoformat(),
                'sample_context': context,
                'is_processed': False
            })
        
        with open(UNRECOGNIZED_FILE, 'w', encoding='utf-8') as f:
            json.dump(unrecognized_data, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Warning: Could not save to unrecognized file: {e}")

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ocr-service"}

@app.get("/api/v1/search/suggestions")
async def get_search_suggestions(q: str = "", limit: int = 10, db: Session = Depends(get_db)):
    suggestions = []
    query_lower = q.lower() if q else ""
    
    additives = db.query(FoodAdditive).all()
    for additive in additives:
        if query_lower:
            if (query_lower in additive.name.lower() or 
                (additive.name_en and query_lower in additive.name_en.lower())):
                suggestions.append(SearchSuggestion(
                    name=additive.name,
                    ingredient_type="additive",
                    category=additive.category.value if additive.category else None,
                    risk_level=additive.risk_level.value if additive.risk_level else None
                ))
        else:
            suggestions.append(SearchSuggestion(
                name=additive.name,
                ingredient_type="additive",
                category=additive.category.value if additive.category else None,
                risk_level=additive.risk_level.value if additive.risk_level else None
            ))
    
    raw_materials = db.query(RawMaterial).all()
    for rm in raw_materials:
        if query_lower:
            if (query_lower in rm.name.lower() or 
                (rm.name_en and query_lower in rm.name_en.lower()) or
                (rm.aliases and any(query_lower in alias.lower() for alias in rm.aliases))):
                suggestions.append(SearchSuggestion(
                    name=rm.name,
                    ingredient_type="raw_material",
                    category=rm.category.value if rm.category else None
                ))
        else:
            suggestions.append(SearchSuggestion(
                name=rm.name,
                ingredient_type="raw_material",
                category=rm.category.value if rm.category else None
            ))
    
    if query_lower:
        suggestions.sort(key=lambda x: (
            0 if x.name.lower().startswith(query_lower) else
            1 if query_lower in x.name.lower() else 2,
            x.name
        ))
    
    return suggestions[:limit]

@app.get("/api/v1/search")
async def search_ingredients(q: str = "", limit: int = 20, db: Session = Depends(get_db)):
    results = []
    query_lower = q.lower() if q else ""
    
    additives = db.query(FoodAdditive).all()
    for additive in additives:
        relevance = 0.0
        if query_lower:
            if additive.name.lower() == query_lower:
                relevance = 100.0
            elif additive.name.lower().startswith(query_lower):
                relevance = 80.0
            elif query_lower in additive.name.lower():
                relevance = 60.0
            elif additive.name_en and query_lower in additive.name_en.lower():
                relevance = 50.0
            elif additive.description and query_lower in additive.description.lower():
                relevance = 30.0
            elif additive.function and query_lower in additive.function.lower():
                relevance = 25.0
        
        if not query_lower or relevance > 0:
            results.append(SearchResult(
                name=additive.name,
                ingredient_type="additive",
                in_database=True,
                category=additive.category.value if additive.category else None,
                risk_level=additive.risk_level.value if additive.risk_level else None,
                description=additive.description,
                adi_value=additive.adi_value,
                function=additive.function,
                risk_description=additive.risk_description,
                relevance_score=relevance
            ))
    
    raw_materials = db.query(RawMaterial).all()
    for rm in raw_materials:
        relevance = 0.0
        if query_lower:
            if rm.name.lower() == query_lower:
                relevance = 100.0
            elif rm.name.lower().startswith(query_lower):
                relevance = 80.0
            elif query_lower in rm.name.lower():
                relevance = 60.0
            elif rm.name_en and query_lower in rm.name_en.lower():
                relevance = 50.0
            elif rm.aliases and any(query_lower in alias.lower() for alias in rm.aliases):
                relevance = 55.0
            elif rm.description and query_lower in rm.description.lower():
                relevance = 30.0
            elif rm.health_benefits and query_lower in rm.health_benefits.lower():
                relevance = 25.0
        
        if not query_lower or relevance > 0:
            results.append(SearchResult(
                name=rm.name,
                ingredient_type="raw_material",
                in_database=True,
                category=rm.category.value if rm.category else None,
                description=rm.description,
                image_url=rm.image_url,
                calories=rm.calories,
                protein=rm.protein,
                fat=rm.fat,
                carbohydrates=rm.carbohydrates,
                sugar=rm.sugar,
                health_benefits=rm.health_benefits,
                edible_value=rm.edible_value,
                relevance_score=relevance
            ))
    
    results.sort(key=lambda x: (-x.relevance_score, x.name))
    
    return results[:limit]

@app.post("/api/v1/ocr/extract")
async def extract_text(file: UploadFile = File(...), db: Session = Depends(get_db)):
    import time
    start_time = time.time()
    
    try:
        t0 = time.time()
        file_bytes = await file.read()
        image_id = str(uuid.uuid4())
        file_path = os.path.join(UPLOAD_DIR, f"{image_id}.{file.filename.split('.')[-1]}")

        with open(file_path, 'wb') as f:
            f.write(file_bytes)
        print(f"[计时] 文件保存: {time.time() - t0:.3f}秒")

        t1 = time.time()
        abs_file_path = os.path.abspath(file_path)
        print(f"[计时] 获取绝对路径: {time.time() - t1:.3f}秒")

        t2 = time.time()
        messages = [{
            "role": "user",
            "content": [
                {"image": f"file://{abs_file_path}"},
                {"text": "请仔细观察这张图片，识别并提取其中的配料表信息。要求：1. 如果图片中包含配料表，请列出所有配料成分 2. 按照配料在配料表中的顺序列出（含量从高到低）3. 识别配料表中可能包含的食品添加剂，并标注出来 4. 如果图片中没有配料表，请说明图片中显示的是什么内容。请以JSON格式返回结果，格式如下：{\"has_ingredients\": true/false, \"ingredients\": [\"配料1\", \"配料2\", ...], \"additives\": [\"添加剂1\", \"添加剂2\", ...], \"description\": \"图片内容描述\"}"}
            ]
        }]

        response = MultiModalConversation.call(
            api_key=qwen_settings.DASHSCOPE_API_KEY,
            model=qwen_settings.QWEN_MODEL,
            messages=messages,
            vl_high_resolution_images=True
        )
        print(f"[计时] 通义千问API调用: {time.time() - t2:.3f}秒 ⚠️ 主要耗时")

        t3 = time.time()
        raw_text = response.output.choices[0].message.content[0]["text"]
        ocr_json = parse_json_from_response(raw_text)
        print(f"[计时] JSON解析: {time.time() - t3:.3f}秒")

        t4 = time.time()
        ingredients = []
        if "ingredients" in ocr_json:
            ingredients.extend(ocr_json["ingredients"])
        if "additives" in ocr_json:
            ingredients.extend(ocr_json["additives"])

        seen = set()
        ingredient_infos = []
        unrecognized_list = []

        for ingredient in ingredients:
            sub_ingredients = extract_additives_from_complex(ingredient)

            for sub in sub_ingredients:
                normalized = normalize_ingredient(sub)
                if normalized in seen:
                    continue
                seen.add(normalized)

                additive = query_additive_from_db(db, sub)
                if additive:
                    ingredient_infos.append(IngredientInfo(
                        name=sub,
                        ingredient_type="additive",
                        in_database=True,
                        category=additive.category.value if additive.category else None,
                        risk_level=additive.risk_level.value if additive.risk_level else None,
                        description=additive.description,
                        adi_value=additive.adi_value,
                        function=additive.function,
                        risk_description=additive.risk_description
                    ))
                    continue

                raw_material = query_raw_material_from_db(db, sub)
                if raw_material:
                    ingredient_infos.append(IngredientInfo(
                        name=sub,
                        ingredient_type="raw_material",
                        in_database=True,
                        category=raw_material.category.value if raw_material.category else None,
                        description=raw_material.description,
                        image_url=raw_material.image_url,
                        calories=raw_material.calories,
                        protein=raw_material.protein,
                        fat=raw_material.fat,
                        carbohydrates=raw_material.carbohydrates,
                        sugar=raw_material.sugar,
                        health_benefits=raw_material.health_benefits,
                        edible_value=raw_material.edible_value
                    ))
                    continue

                save_unrecognized_ingredient(db, sub, ", ".join(ingredients[:5]))
                unrecognized_list.append(sub)
                ingredient_infos.append(IngredientInfo(
                    name=sub,
                    ingredient_type="unknown",
                    in_database=False
                ))

        print(f"[计时] 数据库查询处理: {time.time() - t4:.3f}秒")
        print(f"[计时] ========== 总耗时: {time.time() - start_time:.3f}秒 ==========")

        return {
            "success": True,
            "image_id": image_id,
            "ocr_text": raw_text,
            "ingredients": ingredients,
            "additives": ingredient_infos,
            "unrecognized": unrecognized_list
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
