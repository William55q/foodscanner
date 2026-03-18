from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.shared.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    profiles = relationship("UserProfile", back_populates="user")
    scan_history = relationship("ScanHistory", back_populates="user")
    intake_records = relationship("IntakeRecord", back_populates="user")

class UserProfile(Base):
    __tablename__ = "user_profiles"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    age = Column(Integer)
    gender = Column(String)
    weight = Column(Float)
    height = Column(Float)
    activity_level = Column(String)
    health_conditions = Column(JSON)
    is_primary = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", back_populates="profiles")

class ScanHistory(Base):
    __tablename__ = "scan_history"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"))
    image_id = Column(String)
    ocr_result = Column(JSON)
    ingredients = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", back_populates="scan_history")
    reports = relationship("HealthReport", back_populates="scan")

class HealthReport(Base):
    __tablename__ = "health_reports"
    
    id = Column(String, primary_key=True, index=True)
    scan_id = Column(String, ForeignKey("scan_history.id"), nullable=False)
    overall_rating = Column(String)
    risk_summary = Column(JSON)
    nutrient_intake = Column(JSON)
    recommendations = Column(JSON)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    
    scan = relationship("ScanHistory", back_populates="reports")

class IntakeRecord(Base):
    __tablename__ = "intake_records"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    scan_id = Column(String, ForeignKey("scan_history.id"))
    profile_id = Column(String, ForeignKey("user_profiles.id"))
    serving_size = Column(Float)
    nutrients = Column(JSON)
    intake_date = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", back_populates="intake_records")
