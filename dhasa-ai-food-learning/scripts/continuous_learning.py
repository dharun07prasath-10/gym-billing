"""
DHASA AI — Continuous Learning Pipeline
Accepts user-contributed images ONLY with explicit consent, validates labels,
stages approved samples, and gates model release on validation accuracy.
"""
import json
import shutil
from pathlib import Path
from datetime import datetime


def submit_user_contribution(
    image_path: Path,
    predicted_label: str,
    confirmed_label: str,
    user_consent: bool,
    config_path: Path,
    staging_dir: Path,
) -> dict:
    if not user_consent:
        return {"accepted": False, "reason": "Explicit user consent is required."}

    categories = json.loads(config_path.read_text(encoding="utf-8")).get("regions", {})
    allowed = {item for items in categories.values() for item in items}
    clean_label = confirmed_label.strip().lower()

    if clean_label not in allowed:
        return {"accepted": False, "reason": f"Label '{clean_label}' is not in approved food categories."}

    dest_dir = staging_dir / clean_label
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_file = dest_dir / f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{image_path.name}"
    shutil.copy2(image_path, dest_file)

    return {
        "accepted": True,
        "predicted_label": predicted_label,
        "confirmed_label": clean_label,
        "staged_path": str(dest_file),
    }


def should_release_model(new_accuracy: float, previous_accuracy: float, min_threshold: float = 0.80) -> bool:
    """Only release a fine-tuned model if it meets quality & non-regression gates."""
    return new_accuracy >= min_threshold and new_accuracy >= previous_accuracy
