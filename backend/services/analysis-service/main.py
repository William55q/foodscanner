from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict

app = FastAPI(title="FoodScan Analysis Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class IngredientAnalysisRequest(BaseModel):
    ingredients: List[str]
    language: str = "zh"

class RiskAssessment(BaseModel):
    ingredient: str
    risk_level: str
    risk_tags: List[str]
    description: str

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "analysis-service"}

@app.post("/api/v1/analysis/ingredients")
async def analyze_ingredients(request: IngredientAnalysisRequest):
    try:
        mock_results = []
        for ingredient in request.ingredients:
            mock_results.append({
                "ingredient": ingredient,
                "risk_level": "low",
                "risk_tags": [],
                "description": f"Analysis for {ingredient}"
            })
        
        return {
            "status": "success",
            "results": mock_results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
