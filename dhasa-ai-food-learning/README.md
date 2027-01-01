# DHASA AI — Large-Scale Food Image Learning System

## Structure
- `config/food_categories.json` — Regional & international food taxonomy (Tamil Nadu, Kerala, Andhra, Karnataka, North Indian, International).
- `scripts/prepare_dataset.py` — Ingests Food-101, UECFOOD256, and regional datasets; deduplicates with perceptual hashing (`imagehash`); validates labels; splits into `train/val/test`.
- `scripts/train_model.py` — Fine-tunes an EfficientNet classifier (`timm`) and writes `artifacts/training_report.json` with accuracy, confusion matrix, and training history.
- `scripts/continuous_learning.py` — Consent-gated user contribution intake and accuracy-gated model release.
- `api/recognition_service.py` — FastAPI service combining visual classification with image feature analysis and consent-based feedback.

## GitHub Safety
`data/`, `artifacts/`, private user images, and `.pth`/`.pt` checkpoints are excluded in `.gitignore`.
