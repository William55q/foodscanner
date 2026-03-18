import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.database.models_additives import Base, FoodAdditive, AdditiveCategory, RiskLevel
from backend.database.seed_data.additives_data import FOOD_ADDITIVES_DATA

DATABASE_URL = "sqlite:///foodscan.db"
engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("数据库表创建成功！")

def seed_additives_data(db):
    print("\n开始填充添加剂数据...")
    
    for data in FOOD_ADDITIVES_DATA:
        existing = db.query(FoodAdditive).filter(FoodAdditive.name == data["name"]).first()
        if existing:
            print(f"  跳过已存在的添加剂: {data['name']}")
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
        print(f"  添加: {data['name']}")
    
    db.commit()
    print(f"\n成功填充 {len(FOOD_ADDITIVES_DATA)} 种添加剂！")

def main():
    print("=" * 60)
    print("数据库初始化（SQLite简化版）")
    print("=" * 60)
    
    create_tables()
    
    db = SessionLocal()
    
    try:
        seed_additives_data(db)
        print("\n" + "=" * 60)
        print("数据库初始化完成！")
        print("=" * 60)
        
        print("\n数据库统计:")
        print("-" * 60)
        total = db.query(FoodAdditive).count()
        print(f"  总添加剂数: {total}")
        
        high_risk = db.query(FoodAdditive).filter(FoodAdditive.risk_level == RiskLevel.high).count()
        print(f"  高风险: {high_risk}")
        
        medium_risk = db.query(FoodAdditive).filter(FoodAdditive.risk_level == RiskLevel.medium).count()
        print(f"  中风险: {medium_risk}")
        
        low_risk = db.query(FoodAdditive).filter(FoodAdditive.risk_level == RiskLevel.low).count()
        print(f"  低风险: {low_risk}")
        
        safe = db.query(FoodAdditive).filter(FoodAdditive.risk_level == RiskLevel.safe).count()
        print(f"  安全: {safe}")
        
    except Exception as e:
        print(f"\n错误: {str(e)}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
