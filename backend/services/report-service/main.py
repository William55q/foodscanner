from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional

app = FastAPI(title="FoodScan Report Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ReportRequest(BaseModel):
    scan_id: str
    user_id: Optional[str] = None
    include_recommendations: bool = True

class HealthReport(BaseModel):
    report_id: str
    scan_id: str
    overall_rating: str
    risk_summary: List[Dict]
    nutrient_intake: Dict
    recommendations: List[str]
    generated_at: str

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "report-service"}

@app.post("/api/v1/reports/generate")
async def generate_report(request: ReportRequest):
    try:
        return {
            "status": "success",
            "report": {
                "report_id": "mock-report-id",
                "scan_id": request.scan_id,
                "overall_rating": "B",
                "risk_summary": [],
                "nutrient_intake": {},
                "recommendations": [],
                "generated_at": "2024-01-01T00:00:00Z"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
