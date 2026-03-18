import os
import sys
import uuid
import base64
import json
import re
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
from backend.database.models_additives import FoodAdditive, AdditiveCategory, Base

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

class IngredientInfo(BaseModel):
    name: str
    in_database: bool
    category: Optional[str] = None
    risk_level: Optional[str] = None
    description: Optional[str] = None
    adi_value: Optional[float] = None
    function: Optional[str] = None
    risk_description: Optional[str] = None

class OCRResponse(BaseModel):
    success: bool
    image_id: str
    ocr_text: str
    ingredients: List[str]
    additives: List[IngredientInfo]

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
    result = [name]
    name = normalize_ingredient(name)

    if '（' in name or '(' in name:
        match = re.search(r'[（(]([^）)]+)[）)]', name)
        if match:
            inner = match.group(1)
            if '、' in inner or ',' in inner:
                parts = re.split(r'[、,]', inner)
                result = [name] + parts
            else:
                result = [name, inner]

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

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ocr-service"}

@app.post("/api/v1/ocr/extract")
async def extract_text(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        file_bytes = await file.read()
        image_id = str(uuid.uuid4())
        file_path = os.path.join(UPLOAD_DIR, f"{image_id}.{file.filename.split('.')[-1]}")

        with open(file_path, 'wb') as f:
            f.write(file_bytes)

        image_base64 = encode_image_to_base64(file_path)

        messages = [{
            "role": "user",
            "content": [
                {"image": f"data:image/jpeg;base64,{image_base64}"},
                {"text": "请仔细观察这张图片，识别并提取其中的配料表信息。要求：1. 如果图片中包含配料表，请列出所有配料成分 2. 按照配料在配料表中的顺序列出（含量从高到低）3. 识别配料表中可能包含的食品添加剂，并标注出来 4. 如果图片中没有配料表，请说明图片中显示的是什么内容。请以JSON格式返回结果，格式如下：{\"has_ingredients\": true/false, \"ingredients\": [\"配料1\", \"配料2\", ...], \"additives\": [\"添加剂1\", \"添加剂2\", ...], \"description\": \"图片内容描述\"}"}
            ]
        }]

        response = MultiModalConversation.call(
            api_key=qwen_settings.DASHSCOPE_API_KEY,
            model=qwen_settings.QWEN_MODEL,
            messages=messages,
            vl_high_resolution_images=True
        )

        raw_text = response.output.choices[0].message.content[0]["text"]
        ocr_json = parse_json_from_response(raw_text)

        ingredients = []
        if "ingredients" in ocr_json:
            ingredients.extend(ocr_json["ingredients"])
        if "additives" in ocr_json:
            ingredients.extend(ocr_json["additives"])

        seen = set()
        ingredient_infos = []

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
                        in_database=True,
                        category=additive.category.value if additive.category else None,
                        risk_level=additive.risk_level.value if additive.risk_level else None,
                        description=additive.description,
                        adi_value=additive.adi_value,
                        function=additive.function,
                        risk_description=additive.risk_description
                    ))
                else:
                    ingredient_infos.append(IngredientInfo(
                        name=sub,
                        in_database=False
                    ))

        return {
            "success": True,
            "image_id": image_id,
            "ocr_text": raw_text,
            "ingredients": ingredients,
            "additives": ingredient_infos
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
