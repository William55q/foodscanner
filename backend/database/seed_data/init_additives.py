import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from backend.shared.database import SessionLocal, engine
from backend.database.models_additives import Base, FoodAdditive, AdditiveRiskTag, AdditiveStandard, AdditiveCategory, RiskLevel
from backend.database.seed_data.additives_data import FOOD_ADDITIVES_DATA

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully!")

def seed_additives(db: Session):
    for data in FOOD_ADDITIVES_DATA:
        existing = db.query(FoodAdditive).filter(FoodAdditive.name == data["name"]).first()
        if existing:
            print(f"Additive {data['name']} already exists, skipping...")
            continue
        
        additive = FoodAdditive(
            name=data["name"],
            name_en=data.get("name_en"),
            aliases=data.get("aliases", []),
            e_number=data.get("e_number"),
            category=AdditiveCategory(data["category"]),
            description=data.get("description"),
            function=data.get("function"),
            risk_level=RiskLevel(data.get("risk_level", "unknown")),
            risk_description=data.get("risk_description"),
            adi_value=data.get("adi_value"),
            adi_unit=data.get("adi_unit", "mg/kg bw/day"),
            who_standard=data.get("who_standard"),
            fda_status=data.get("fda_status"),
            china_gb_status=data.get("china_gb_status"),
            eu_status=data.get("eu_status"),
            common_foods=data.get("common_foods", []),
            children_safe=data.get("children_safe", True),
            pregnancy_safe=data.get("pregnancy_safe", True),
            allergy_warning=data.get("allergy_warning", False),
            allergy_info=data.get("allergy_info")
        )
        db.add(additive)
        print(f"Added additive: {data['name']}")
    
    db.commit()
    print(f"Seeded {len(FOOD_ADDITIVES_DATA)} additives!")

def seed_risk_tags(db: Session):
    risk_tags_data = [
        {"additive_name": "苯甲酸钠", "tag_name": "可能致癌", "tag_description": "酸性条件下可能与维生素C反应生成苯", "severity": 3},
        {"additive_name": "苯甲酸钠", "tag_name": "过敏原", "tag_description": "可能导致皮疹、哮喘等过敏反应", "severity": 2},
        {"additive_name": "亚硝酸钠", "tag_name": "强致癌风险", "tag_description": "与胺类反应生成亚硝胺", "severity": 5},
        {"additive_name": "亚硝酸钠", "tag_name": "婴幼儿禁用", "tag_description": "可能导致高铁血红蛋白血症", "severity": 5},
        {"additive_name": "硝酸钠", "tag_name": "致癌风险", "tag_description": "体内可转化为亚硝酸盐", "severity": 4},
        {"additive_name": "柠檬黄", "tag_name": "儿童多动", "tag_description": "可能导致儿童多动症", "severity": 3},
        {"additive_name": "柠檬黄", "tag_name": "过敏原", "tag_description": "可能导致皮疹、哮喘", "severity": 2},
        {"additive_name": "胭脂红", "tag_name": "儿童多动", "tag_description": "可能导致儿童多动症", "severity": 3},
        {"additive_name": "胭脂红", "tag_name": "美国禁用", "tag_description": "FDA禁止使用", "severity": 3},
        {"additive_name": "苋菜红", "tag_name": "强致癌风险", "tag_description": "动物实验显示致癌", "severity": 5},
        {"additive_name": "苋菜红", "tag_name": "多国禁用", "tag_description": "美国、俄罗斯、欧盟等禁止", "severity": 4},
        {"additive_name": "日落黄", "tag_name": "儿童多动", "tag_description": "可能导致儿童多动症", "severity": 3},
        {"additive_name": "BHA", "tag_name": "潜在致癌", "tag_description": "动物实验显示可能致癌", "severity": 3},
        {"additive_name": "BHT", "tag_name": "潜在致癌", "tag_description": "动物实验显示可能致癌", "severity": 3},
        {"additive_name": "TBHQ", "tag_name": "日本禁用", "tag_description": "日本禁止使用此添加剂", "severity": 2},
        {"additive_name": "阿斯巴甜", "tag_name": "PKU禁用", "tag_description": "苯丙酮尿症患者必须避免", "severity": 5},
        {"additive_name": "二氧化钛", "tag_name": "欧盟禁用", "tag_description": "2022年起欧盟禁止使用", "severity": 3},
        {"additive_name": "脱氢乙酸钠", "tag_name": "肝肾负担", "tag_description": "长期过量可能对肝肾造成负担", "severity": 2},
    ]
    
    for tag_data in risk_tags_data:
        additive = db.query(FoodAdditive).filter(FoodAdditive.name == tag_data["additive_name"]).first()
        if not additive:
            print(f"Additive {tag_data['additive_name']} not found, skipping tag...")
            continue
        
        existing_tag = db.query(AdditiveRiskTag).filter(
            AdditiveRiskTag.additive_id == additive.id,
            AdditiveRiskTag.tag_name == tag_data["tag_name"]
        ).first()
        
        if existing_tag:
            continue
        
        risk_tag = AdditiveRiskTag(
            additive_id=additive.id,
            tag_name=tag_data["tag_name"],
            tag_description=tag_data["tag_description"],
            severity=tag_data["severity"]
        )
        db.add(risk_tag)
        print(f"Added risk tag: {tag_data['additive_name']} - {tag_data['tag_name']}")
    
    db.commit()
    print("Risk tags seeded successfully!")

def main():
    print("Starting database seeding...")
    
    create_tables()
    
    db = SessionLocal()
    try:
        seed_additives(db)
        seed_risk_tags(db)
        print("\nDatabase seeding completed!")
    except Exception as e:
        print(f"Error during seeding: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
