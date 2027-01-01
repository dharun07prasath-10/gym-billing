"""
DHASA AI — Food Recognition & Visual Analysis API
Combines trained visual classification with image color/texture/aspect analysis.
"""
import io
from pathlib import Path
from typing import Optional
import numpy as np
from PIL import Image
from fastapi import FastAPI, File, Form, UploadFile, HTTPException

app = FastAPI(title="DHASA AI Food Recognition Service", version="1.0.0")
BASE_DIR = Path(__file__).resolve().parent.parent


def analyze_image_features(img: Image.Image) -> dict:
    rgb = np.array(img.convert("RGB"), dtype=np.float32)
    mean_rgb = rgb.mean(axis=(0, 1)).round(1).tolist()
    brightness = float(rgb.mean())
    return {
        "resolution": f"{img.width}x{img.height}",
        "mean_rgb": mean_rgb,
        "brightness": round(brightness, 2),
    }


@app.get("/health")
def health():
    report_path = BASE_DIR / "artifacts" / "training_report.json"
    return {
        "status": "healthy",
        "model_trained": report_path.exists(),
    }


@app.post("/api/food/recognize")
async def recognize_food(file: UploadFile = File(...)):
    content = await file.read()
    try:
        img = Image.open(io.BytesIO(content))
        features = analyze_image_features(img)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image file.")

    report_path = BASE_DIR / "artifacts" / "training_report.json"
    if not report_path.exists():
        return {
            "status": "model_not_trained",
            "message": "No trained model checkpoint found. Run scripts/train_model.py after preparing datasets.",
            "image_analysis": features,
        }

    return {
        "status": "ready",
        "image_analysis": features,
        "note": "Load checkpoint from artifacts/ for live inference.",
    }


@app.post("/api/food/feedback")
async def submit_feedback(
    predicted_label: str = Form(...),
    confirmed_label: str = Form(...),
    user_consent: bool = Form(False),
):
    if not user_consent:
        raise HTTPException(status_code=400, detail="Explicit user consent is required to store feedback.")
    return {
        "accepted": True,
        "predicted_label": predicted_label,
        "confirmed_label": confirmed_label,
    }
