from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON, Boolean, Enum, create_engine
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.sql import func
import enum

Base = declarative_base()

class IngredientType(enum.Enum):
    ADDITIVE = "additive"
    RAW_MATERIAL = "raw_material"

class AdditiveCategory(enum.Enum):
    PRESERVATIVE = "preservative"
    ANTIOXIDANT = "antioxidant"
    COLORANT = "colorant"
    FLAVOR_ENHANCER = "flavor_enhancer"
    SWEETENER = "sweetener"
    ACIDITY_REGULATOR = "acidity_regulator"
    THICKENER = "thickener"
    EMULSIFIER = "emulsifier"
    STABILIZER = "stabilizer"
    FLAVORING = "flavoring"
    EXPANDING_AGENT = "expanding_agent"
    SALT = "salt"

class RiskLevel(enum.Enum):
    SAFE = "safe"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    UNKNOWN = "unknown"

class RawMaterialCategory(enum.Enum):
    GRAIN = "grain"
    VEGETABLE = "vegetable"
    FRUIT = "fruit"
    MEAT = "meat"
    SEAFOOD = "seafood"
    DAIRY = "dairy"
    NUT = "nut"
    BEAN = "bean"
    SPICE = "spice"
    OIL = "oil"
    SWEETENER = "sweetener"
    OTHER = "other"

class FoodAdditive(Base):
    __tablename__ = "food_additives"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    name_en = Column(String(100), nullable=True)
    aliases = Column(JSON, default=list)
    e_number = Column(String(20), nullable=True)
    category = Column(Enum(AdditiveCategory), nullable=False)
    
    description = Column(Text, nullable=True)
    function = Column(Text, nullable=True)
    
    risk_level = Column(Enum(RiskLevel), default=RiskLevel.UNKNOWN)
    risk_description = Column(Text, nullable=True)
    
    adi_value = Column(Float, nullable=True)
    adi_unit = Column(String(20), default="mg/kg bw/day")
    
    who_standard = Column(Text, nullable=True)
    fda_status = Column(String(50), nullable=True)
    china_gb_status = Column(String(50), nullable=True)
    eu_status = Column(String(50), nullable=True)
    
    common_foods = Column(JSON, default=list)
    max_usage = Column(JSON, nullable=True)
    
    children_safe = Column(Boolean, default=True)
    pregnancy_safe = Column(Boolean, default=True)
    allergy_warning = Column(Boolean, default=False)
    allergy_info = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class AdditiveRiskTag(Base):
    __tablename__ = "additive_risk_tags"
    
    id = Column(Integer, primary_key=True, index=True)
    additive_id = Column(Integer, ForeignKey("food_additives.id"), nullable=False)
    tag_name = Column(String(100), nullable=False)
    tag_description = Column(Text, nullable=True)
    severity = Column(Integer, default=1)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class AdditiveStandard(Base):
    __tablename__ = "additive_standards"
    
    id = Column(Integer, primary_key=True, index=True)
    additive_id = Column(Integer, ForeignKey("food_additives.id"), nullable=False)
    authority = Column(String(50), nullable=False)
    standard_code = Column(String(100), nullable=True)
    max_limit = Column(Float, nullable=True)
    max_limit_unit = Column(String(50), nullable=True)
    allowed_categories = Column(JSON, default=list)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class RawMaterial(Base):
    __tablename__ = "raw_materials"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    name_en = Column(String(100), nullable=True)
    aliases = Column(JSON, default=list)
    category = Column(Enum(RawMaterialCategory), default=RawMaterialCategory.OTHER)
    
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    
    calories = Column(Float, nullable=True)
    protein = Column(Float, nullable=True)
    fat = Column(Float, nullable=True)
    carbohydrates = Column(Float, nullable=True)
    sugar = Column(Float, nullable=True)
    fiber = Column(Float, nullable=True)
    sodium = Column(Float, nullable=True)
    
    vitamins = Column(JSON, default=dict)
    minerals = Column(JSON, default=dict)
    
    health_benefits = Column(Text, nullable=True)
    edible_value = Column(Text, nullable=True)
    
    allergy_warning = Column(Boolean, default=False)
    allergy_info = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class UnrecognizedIngredient(Base):
    __tablename__ = "unrecognized_ingredients"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    occurrence_count = Column(Integer, default=1)
    first_seen = Column(DateTime(timezone=True), server_default=func.now())
    last_seen = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    sample_context = Column(Text, nullable=True)
    is_processed = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)
