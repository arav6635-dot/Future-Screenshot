from __future__ import annotations

import logging
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.models import FutureScreenshotResponse, IdeaRequest
from app.services.gemini_service import GeminiService

load_dotenv()

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"


settings = get_settings()
app = FastAPI(title=settings.app_title)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/api/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/generate", response_model=FutureScreenshotResponse)
def generate_screenshot(payload: IdeaRequest) -> FutureScreenshotResponse:
    try:
        service = GeminiService(settings)
        return service.generate_future_screenshot(payload)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except Exception as exc:  # pragma: no cover - defensive error boundary
        logger.exception("Gemini request failed")
        raise HTTPException(
            status_code=502,
            detail=f"Gemini request failed: {type(exc).__name__}: {exc}",
        ) from exc


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")
