"""
DHASA AI — Dataset Preparation, Deduplication & Versioning Script
Supports Food-101, UECFOOD256, and Indian regional food datasets.
"""
import json
import shutil
import hashlib
from pathlib import Path
from datetime import datetime
from PIL import Image
import imagehash


def load_allowed_categories(config_path: Path) -> set[str]:
    data = json.loads(config_path.read_text(encoding="utf-8"))
    categories = set()
    for items in data.get("regions", {}).values():
        categories.update(items)
    return categories


def prepare_dataset(
    raw_dir: Path,
    output_dir: Path,
    config_path: Path,
    dataset_version: str = "1.0.0",
    train_ratio: float = 0.8,
    val_ratio: float = 0.1,
) -> dict:
    allowed = load_allowed_categories(config_path)
    seen_hashes: set[str] = set()
    stats = {"accepted": 0, "duplicates_removed": 0, "invalid_labels": 0, "corrupt_images": 0}

    for split in ("train", "val", "test"):
        (output_dir / split).mkdir(parents=True, exist_ok=True)

    for category_dir in sorted(raw_dir.iterdir()):
        if not category_dir.is_dir():
            continue
        label = category_dir.name.lower().strip()
        if label not in allowed:
            stats["invalid_labels"] += 1
            continue

        valid_files = []
        for img_path in category_dir.glob("*"):
            if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            try:
                with Image.open(img_path) as img:
                    img.verify()
                with Image.open(img_path) as img:
                    phash = str(imagehash.phash(img.convert("RGB")))
                if phash in seen_hashes:
                    stats["duplicates_removed"] += 1
                    continue
                seen_hashes.add(phash)
                valid_files.append(img_path)
            except Exception:
                stats["corrupt_images"] += 1

        # Deterministic split by filename hash
        for img_path in valid_files:
            bucket = int(hashlib.md5(img_path.name.encode()).hexdigest(), 16) % 100
            if bucket < int(train_ratio * 100):
                split = "train"
            elif bucket < int((train_ratio + val_ratio) * 100):
                split = "val"
            else:
                split = "test"

            dest_dir = output_dir / split / label
            dest_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(img_path, dest_dir / img_path.name)
            stats["accepted"] += 1

    manifest = {
        "dataset_version": dataset_version,
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "stats": stats,
    }
    (output_dir / "dataset_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent
    result = prepare_dataset(
        raw_dir=base / "data" / "raw",
        output_dir=base / "data" / "processed",
        config_path=base / "config" / "food_categories.json",
    )
    print(json.dumps(result, indent=2))
