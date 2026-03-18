import os
import sys
import base64
import requests
import json
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database.models_additives import FoodAdditive, AdditiveCategory, RiskLevel
from backend.shared.qwen_config import qwen_settings

DATABASE_URL = "sqlite:///foodscan.db"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def encode_image_to_base64(image_path):
    with open(image_path, 'rb') as image_file:
        return base64.b64encode(image_file.read()).decode('utf-8')

def traditional_to_simplified(text):
    conv = [
        ('維生素', '维生素'), ('維', '维'),
        ('鹽', '盐'), ('鈉', '钠'), ('鉀', '钾'), ('鈣', '钙'), ('鎂', '镁'),
        ('鐵', '铁'), ('鋅', '锌'), ('銅', '铜'), ('錳', '锰'),
        ('銨粉', '铵粉'), ('碳酸銨', '碳酸铵'), ('碳酸氫', '碳酸氢'), ('碳酸銨', '碳酸铵'),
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

def normalize_ingredient(name):
    name = traditional_to_simplified(name)
    name = name.replace('（', '(').replace('）', ')')
    return name

def extract_additives_from_complex(name):
    import re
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

def query_additive_from_db(db, ingredient_name):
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

def parse_json_from_response(text):
    import re
    json_str = text.strip()
    if json_str.startswith("```json"):
        json_str = json_str[7:]
    if json_str.startswith("```"):
        json_str = json_str[3:]
    if json_str.endswith("```"):
        json_str = json_str[:-3]
    json_str = json_str.strip()
    return json.loads(json_str)

def extract_ingredients_from_json(json_data):
    ingredients = []
    if "ingredients" in json_data:
        ingredients.extend(json_data["ingredients"])
    if "additives" in json_data:
        ingredients.extend(json_data["additives"])
    return list(dict.fromkeys(ingredients))

def call_qwen_api(image_path):
    image_base64 = encode_image_to_base64(image_path)

    from dashscope import MultiModalConversation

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
    json_data = parse_json_from_response(raw_text)
    return json_data

def main():
    image_path = r"c:\LLM\langchain\foodscanner\test2.jpg"

    print("=" * 70)
    print("食品添加剂识别测试 - test2.jpg")
    print("=" * 70)
    print(f"\n图片路径: {image_path}")
    print(f"Qwen模型: {qwen_settings.QWEN_MODEL}")
    print(f"数据库: foodscan.db")
    print("\n" + "-" * 70)

    if not os.path.exists(image_path):
        print(f"错误：图片文件不存在 - {image_path}")
        return

    print("\n[1] 调用Qwen API识别图片...")

    try:
        ocr_json = call_qwen_api(image_path)
        print("    ✓ Qwen API调用成功")
        print(f"\n    原始识别结果:")
        print("    " + "-" * 60)
        print(f"    产品描述: {ocr_json.get('description', 'N/A')}")
        print(f"    配料数量: {len(ocr_json.get('ingredients', []))}")
        print(f"    添加剂数量: {len(ocr_json.get('additives', []))}")
        print("    " + "-" * 60)
    except Exception as e:
        print(f"    ✗ Qwen API调用失败: {e}")
        return

    print("\n[2] 提取配料成分...")
    ingredients = extract_ingredients_from_json(ocr_json)
    print(f"    提取到 {len(ingredients)} 个配料成分")

    print("\n[3] 查询数据库匹配添加剂...")
    db = SessionLocal()

    results = []
    seen = set()

    for ingredient in ingredients:
        sub_ingredients = extract_additives_from_complex(ingredient)

        for sub in sub_ingredients:
            normalized = normalize_ingredient(sub)
            if normalized in seen:
                continue
            seen.add(normalized)

            additive = query_additive_from_db(db, sub)
            if additive:
                results.append({
                    "name": sub,
                    "normalized": normalized,
                    "in_database": True,
                    "category": additive.category.value if additive.category else None,
                    "risk_level": additive.risk_level.value if additive.risk_level else None,
                    "description": additive.description,
                    "adi_value": additive.adi_value,
                    "function": additive.function,
                    "risk_description": additive.risk_description
                })
            else:
                results.append({
                    "name": sub,
                    "normalized": normalized,
                    "in_database": False
                })

    db.close()

    print("\n" + "=" * 70)
    print("识别结果汇总")
    print("=" * 70)

    print(f"\n共识别配料成分: {len(results)} 个")
    print(f"数据库匹配成功: {sum(1 for r in results if r['in_database'])} 个")
    print(f"数据库无记录: {sum(1 for r in results if not r['in_database'])} 个")

    high_risk = [r for r in results if r.get('risk_level') == 'high']
    medium_risk = [r for r in results if r.get('risk_level') == 'medium']
    low_risk = [r for r in results if r.get('risk_level') == 'low']
    safe_risk = [r for r in results if r.get('risk_level') == 'safe']

    if high_risk:
        print(f"\n⚠️  高风险添加剂 ({len(high_risk)}个):")
        for r in high_risk:
            print(f"    - {r['name']} ({r.get('function', 'N/A')})")
            print(f"      描述: {r.get('risk_description', 'N/A')[:60]}...")

    if medium_risk:
        print(f"\n⚡ 中风险添加剂 ({len(medium_risk)}个):")
        for r in medium_risk:
            print(f"    - {r['name']} ({r.get('function', 'N/A')})")
            print(f"      描述: {r.get('risk_description', 'N/A')[:60]}...")

    print("\n" + "-" * 70)
    print("详细配料信息:")
    print("-" * 70)

    for i, r in enumerate(results, 1):
        status = "✓ 数据库匹配" if r['in_database'] else "○ 无数据库记录"
        print(f"\n{i}. {r['name']} [{status}]")

        if r['in_database']:
            print(f"   分类: {r.get('category', 'N/A')}")
            print(f"   功能: {r.get('function', 'N/A')}")
            print(f"   风险等级: {r.get('risk_level', 'N/A')}")
            if r.get('adi_value'):
                print(f"   ADI值: {r.get('adi_value')} mg/kg bw/day")
            if r.get('description'):
                print(f"   描述: {r.get('description', 'N/A')[:80]}...")

    print("\n" + "=" * 70)

if __name__ == "__main__":
    main()
