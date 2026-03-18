from neo4j import GraphDatabase
from typing import List, Dict, Optional
import os

class Neo4jKnowledgeGraph:
    def __init__(self, uri: str, user: str, password: str):
        self.driver = GraphDatabase.driver(uri, auth=(user, password))
    
    def close(self):
        self.driver.close()
    
    def clear_database(self):
        with self.driver.session() as session:
            session.run("MATCH (n) DETACH DELETE n")
            print("Database cleared!")
    
    def create_constraints(self):
        with self.driver.session() as session:
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (i:Ingredient) REQUIRE i.name IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (r:RiskTag) REQUIRE r.name IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (s:Standard) REQUIRE s.code IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (c:Category) REQUIRE c.name IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (a:Authority) REQUIRE a.name IS UNIQUE")
            print("Constraints created!")

def create_ingredient(tx, name: str, name_en: str, e_number: str, category: str, 
                      risk_level: str, description: str, adi_value: float, adi_unit: str):
    query = """
    MERGE (i:Ingredient {name: $name})
    SET i.name_en = $name_en,
        i.e_number = $e_number,
        i.category = $category,
        i.risk_level = $risk_level,
        i.description = $description,
        i.adi_value = $adi_value,
        i.adi_unit = $adi_unit
    WITH i
    MERGE (c:Category {name: $category})
    MERGE (i)-[:BELONGS_TO]->(c)
    RETURN i
    """
    tx.run(query, name=name, name_en=name_en, e_number=e_number, category=category,
           risk_level=risk_level, description=description, adi_value=adi_value, adi_unit=adi_unit)

def create_alias(tx, ingredient_name: str, alias: str):
    query = """
    MATCH (i:Ingredient {name: $ingredient_name})
    MERGE (a:Alias {name: $alias})
    MERGE (i)-[:ALIAS_OF]->(a)
    """
    tx.run(query, ingredient_name=ingredient_name, alias=alias)

def create_risk_tag(tx, ingredient_name: str, tag_name: str, description: str, severity: int):
    query = """
    MATCH (i:Ingredient {name: $ingredient_name})
    MERGE (r:RiskTag {name: $tag_name})
    SET r.description = $description,
        r.severity = $severity
    MERGE (i)-[:HAS_RISK {severity: $severity}]->(r)
    """
    tx.run(query, ingredient_name=ingredient_name, tag_name=tag_name, 
           description=description, severity=severity)

def create_standard(tx, ingredient_name: str, authority: str, status: str, max_limit: float = None):
    query = """
    MATCH (i:Ingredient {name: $ingredient_name})
    MERGE (a:Authority {name: $authority})
    MERGE (s:Standard {code: $ingredient_name + '_' + $authority})
    SET s.status = $status,
        s.max_limit = $max_limit
    MERGE (i)-[:REGULATED_BY]->(s)
    MERGE (s)-[:ISSUED_BY]->(a)
    """
    tx.run(query, ingredient_name=ingredient_name, authority=authority, 
           status=status, max_limit=max_limit)

def create_common_food(tx, ingredient_name: str, food_name: str):
    query = """
    MATCH (i:Ingredient {name: $ingredient_name})
    MERGE (f:Food {name: $food_name})
    MERGE (i)-[:COMMONLY_USED_IN]->(f)
    """
    tx.run(query, ingredient_name=ingredient_name, food_name=food_name)

INGREDIENTS_DATA = [
    {
        "name": "苯甲酸钠",
        "name_en": "Sodium Benzoate",
        "e_number": "E211",
        "category": "防腐剂",
        "risk_level": "medium",
        "description": "常用食品防腐剂，广泛用于酸性食品",
        "adi_value": 5.0,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["安息香酸钠"],
        "risk_tags": [
            {"name": "可能致癌", "description": "酸性条件下可能与维生素C反应生成苯", "severity": 3},
            {"name": "过敏原", "description": "可能导致皮疹、哮喘等过敏反应", "severity": 2}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-5 mg/kg bw/day"},
            {"authority": "FDA", "status": "GRAS"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "允许使用"}
        ],
        "common_foods": ["饮料", "果酱", "酱油", "碳酸饮料", "果汁"]
    },
    {
        "name": "山梨酸钾",
        "name_en": "Potassium Sorbate",
        "e_number": "E202",
        "category": "防腐剂",
        "risk_level": "low",
        "description": "高效安全的防腐剂，抗菌性强",
        "adi_value": 25.0,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["2,4-己二烯酸钾"],
        "risk_tags": [],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-25 mg/kg bw/day"},
            {"authority": "FDA", "status": "GRAS"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "允许使用"}
        ],
        "common_foods": ["果冻", "糖果", "肉制品", "糕点", "饮料"]
    },
    {
        "name": "亚硝酸钠",
        "name_en": "Sodium Nitrite",
        "e_number": "E250",
        "category": "防腐剂",
        "risk_level": "high",
        "description": "肉制品中常用的防腐剂和发色剂",
        "adi_value": 0.07,
        "adi_unit": "mg/kg bw/day",
        "aliases": [],
        "risk_tags": [
            {"name": "强致癌风险", "description": "与胺类反应生成亚硝胺", "severity": 5},
            {"name": "婴幼儿禁用", "description": "可能导致高铁血红蛋白血症", "severity": 5},
            {"name": "孕妇慎用", "description": "WHO列为2A类致癌物", "severity": 4}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-0.07 mg/kg bw/day"},
            {"authority": "FDA", "status": "限制使用"},
            {"authority": "中国GB", "status": "严格限量"},
            {"authority": "EU", "status": "限制使用"}
        ],
        "common_foods": ["香肠", "火腿", "培根", "腊肉"]
    },
    {
        "name": "柠檬黄",
        "name_en": "Tartrazine",
        "e_number": "E102",
        "category": "着色剂",
        "risk_level": "medium",
        "description": "人工合成的水溶性黄色色素",
        "adi_value": 7.5,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["酒石黄", "黄色5号"],
        "risk_tags": [
            {"name": "儿童多动", "description": "可能导致儿童多动症", "severity": 3},
            {"name": "过敏原", "description": "可能导致皮疹、哮喘", "severity": 2}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-7.5 mg/kg bw/day"},
            {"authority": "FDA", "status": "允许使用（需标注）"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "允许使用（需标注）"}
        ],
        "common_foods": ["薯片", "糖果", "饮料", "果冻", "糕点"]
    },
    {
        "name": "胭脂红",
        "name_en": "Ponceau 4R",
        "e_number": "E124",
        "category": "着色剂",
        "risk_level": "medium",
        "description": "人工合成的红色偶氮色素",
        "adi_value": 4.0,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["丽春红4R"],
        "risk_tags": [
            {"name": "儿童多动", "description": "可能导致儿童多动症", "severity": 3},
            {"name": "美国禁用", "description": "FDA禁止使用", "severity": 3}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-4 mg/kg bw/day"},
            {"authority": "FDA", "status": "禁止使用"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "允许使用（需标注）"}
        ],
        "common_foods": ["辣条", "糖果", "果冻", "肉制品"]
    },
    {
        "name": "BHA",
        "name_en": "Butylated Hydroxyanisole",
        "e_number": "E320",
        "category": "抗氧化剂",
        "risk_level": "medium",
        "description": "合成抗氧化剂，防止油脂氧化",
        "adi_value": 0.5,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["丁基羟基茴香醚"],
        "risk_tags": [
            {"name": "潜在致癌", "description": "动物实验显示可能致癌", "severity": 3}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-0.5 mg/kg bw/day"},
            {"authority": "FDA", "status": "GRAS（有限制）"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "限制使用"}
        ],
        "common_foods": ["坚果", "薯片", "油炸食品", "方便面"]
    },
    {
        "name": "BHT",
        "name_en": "Butylated Hydroxytoluene",
        "e_number": "E321",
        "category": "抗氧化剂",
        "risk_level": "medium",
        "description": "合成抗氧化剂，常与BHA配合使用",
        "adi_value": 0.3,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["二丁基羟基甲苯"],
        "risk_tags": [
            {"name": "潜在致癌", "description": "动物实验显示可能致癌", "severity": 3},
            {"name": "日本禁用", "description": "日本禁止使用", "severity": 2}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-0.3 mg/kg bw/day"},
            {"authority": "FDA", "status": "GRAS（有限制）"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "限制使用"}
        ],
        "common_foods": ["坚果", "薯片", "口香糖", "油炸食品"]
    },
    {
        "name": "TBHQ",
        "name_en": "Tert-Butylhydroquinone",
        "e_number": "E319",
        "category": "抗氧化剂",
        "risk_level": "medium",
        "description": "高效合成抗氧化剂",
        "adi_value": 0.7,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["特丁基对苯二酚"],
        "risk_tags": [
            {"name": "日本禁用", "description": "日本禁止使用此添加剂", "severity": 2}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-0.7 mg/kg bw/day"},
            {"authority": "FDA", "status": "GRAS（最大0.02%）"},
            {"authority": "中国GB", "status": "允许使用（最大0.2g/kg）"},
            {"authority": "EU", "status": "允许使用"}
        ],
        "common_foods": ["薯片", "方便面", "油炸食品", "坚果"]
    },
    {
        "name": "阿斯巴甜",
        "name_en": "Aspartame",
        "e_number": "E951",
        "category": "甜味剂",
        "risk_level": "medium",
        "description": "人工合成高倍甜味剂",
        "adi_value": 40.0,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["甜味素", "天冬酰苯丙氨酸甲酯"],
        "risk_tags": [
            {"name": "PKU禁用", "description": "苯丙酮尿症患者必须避免", "severity": 5}
        ],
        "standards": [
            {"authority": "WHO", "status": "ADI: 0-40 mg/kg bw/day"},
            {"authority": "FDA", "status": "允许使用（需标注PKU警告）"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "允许使用（需标注PKU警告）"}
        ],
        "common_foods": ["无糖饮料", "口香糖", "低热量食品"]
    },
    {
        "name": "二氧化钛",
        "name_en": "Titanium Dioxide",
        "e_number": "E171",
        "category": "着色剂",
        "risk_level": "medium",
        "description": "白色无机色素，用于增白",
        "adi_value": None,
        "adi_unit": "mg/kg bw/day",
        "aliases": ["钛白粉"],
        "risk_tags": [
            {"name": "欧盟禁用", "description": "2022年起欧盟禁止使用", "severity": 3}
        ],
        "standards": [
            {"authority": "WHO", "status": "暂无ADI规定"},
            {"authority": "FDA", "status": "允许使用"},
            {"authority": "中国GB", "status": "允许使用"},
            {"authority": "EU", "status": "禁止使用（2022年起）"}
        ],
        "common_foods": ["糖果", "口香糖", "白巧克力", "烘焙食品"]
    }
]

def seed_knowledge_graph(kg: Neo4jKnowledgeGraph):
    print("Seeding knowledge graph...")
    
    with kg.driver.session() as session:
        for ingredient in INGREDIENTS_DATA:
            session.execute_write(
                create_ingredient,
                ingredient["name"],
                ingredient.get("name_en", ""),
                ingredient.get("e_number", ""),
                ingredient["category"],
                ingredient["risk_level"],
                ingredient.get("description", ""),
                ingredient.get("adi_value"),
                ingredient.get("adi_unit", "mg/kg bw/day")
            )
            print(f"Created ingredient: {ingredient['name']}")
            
            for alias in ingredient.get("aliases", []):
                session.execute_write(create_alias, ingredient["name"], alias)
            
            for tag in ingredient.get("risk_tags", []):
                session.execute_write(
                    create_risk_tag,
                    ingredient["name"],
                    tag["name"],
                    tag["description"],
                    tag["severity"]
                )
            
            for standard in ingredient.get("standards", []):
                session.execute_write(
                    create_standard,
                    ingredient["name"],
                    standard["authority"],
                    standard["status"]
                )
            
            for food in ingredient.get("common_foods", []):
                session.execute_write(create_common_food, ingredient["name"], food)
    
    print("Knowledge graph seeded successfully!")

def main():
    uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    user = os.getenv("NEO4J_USER", "neo4j")
    password = os.getenv("NEO4J_PASSWORD", "password")
    
    kg = Neo4jKnowledgeGraph(uri, user, password)
    
    try:
        kg.create_constraints()
        seed_knowledge_graph(kg)
        
        print("\nKnowledge graph initialization completed!")
        print("\nSample queries you can run:")
        print("1. MATCH (i:Ingredient)-[:HAS_RISK]->(r:RiskTag) RETURN i.name, r.name")
        print("2. MATCH (i:Ingredient)-[:REGULATED_BY]->(s:Standard)-[:ISSUED_BY]->(a:Authority) WHERE a.name = 'FDA' RETURN i.name, s.status")
        print("3. MATCH (i:Ingredient)-[:COMMONLY_USED_IN]->(f:Food) WHERE f.name = '薯片' RETURN i.name")
        
    finally:
        kg.close()

if __name__ == "__main__":
    main()
