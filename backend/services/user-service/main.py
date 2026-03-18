from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional

app = FastAPI(title="FoodScan User Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None

class UserProfile(BaseModel):
    user_id: str
    email: str
    name: Optional[str]
    created_at: str

class VirtualHumanModel(BaseModel):
    age: int
    gender: str
    weight: float
    height: float
    activity_level: str
    health_conditions: Optional[List[str]] = None

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "user-service"}

@app.post("/api/v1/users/register")
async def register_user(user: UserCreate):
    try:
        return {
            "status": "success",
            "user_id": "mock-user-id",
            "message": "User registered successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
