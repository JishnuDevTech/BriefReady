import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .analysis_service import analyse_request
from .schemas import AnalyseRequest, AnalysisResponse


app = FastAPI(title="BriefReady API", version="1.0.0")

origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")]
origin_regex = os.getenv(
    "CORS_ORIGIN_REGEX",
    r"https?://[a-zA-Z0-9-]+-\d+\.app\.github\.dev",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "briefready"}


@app.post("/api/v1/analyse", response_model=AnalysisResponse)
def analyse(payload: AnalyseRequest):
    text = payload.text.strip()
    if len(text) < 10:
        raise HTTPException(status_code=422, detail="Please provide at least 10 characters.")
    try:
        return analyse_request(text)
    except Exception as exc:
        raise HTTPException(status_code=502, detail="The request could not be analysed.") from exc
