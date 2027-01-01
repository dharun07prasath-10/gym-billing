"""
DHASA AI — Food Image Model Training & Evaluation Script
Trains/fine-tunes an EfficientNet classifier and records accuracy, confusion matrix, and model version.
"""
import json
from pathlib import Path
from datetime import datetime
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
import timm
from sklearn.metrics import accuracy_score, confusion_matrix


def train_food_model(
    data_dir: Path,
    artifacts_dir: Path,
    model_name: str = "efficientnet_b0",
    model_version: str = "1.0.0",
    epochs: int = 10,
    batch_size: int = 32,
    lr: float = 3e-4,
) -> dict:
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    artifacts_dir.mkdir(parents=True, exist_ok=True)

    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(224),
        transforms.RandomHorizontalFlip(),
        transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    val_tf = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    train_ds = datasets.ImageFolder(data_dir / "train", transform=train_tf)
    val_ds = datasets.ImageFolder(data_dir / "val", transform=val_tf)
    train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_ds, batch_size=batch_size, shuffle=False, num_workers=2)

    model = timm.create_model(model_name, pretrained=True, num_classes=len(train_ds.classes)).to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr)

    history = []
    best_acc = 0.0
    best_cm = []

    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()
            running_loss += loss.item()

        model.eval()
        preds, targets = [], []
        with torch.no_grad():
            for images, labels in val_loader:
                outputs = model(images.to(device))
                preds.extend(outputs.argmax(dim=1).cpu().tolist())
                targets.extend(labels.tolist())

        val_acc = float(accuracy_score(targets, preds))
        history.append({"epoch": epoch, "train_loss": running_loss / max(1, len(train_loader)), "val_accuracy": val_acc})

        if val_acc >= best_acc:
            best_acc = val_acc
            best_cm = confusion_matrix(targets, preds).tolist()
            torch.save({"model_state": model.state_dict(), "classes": train_ds.classes}, artifacts_dir / f"dhasa_food_{model_version}.pth")

    report = {
        "model_version": model_version,
        "architecture": model_name,
        "trained_at": datetime.utcnow().isoformat() + "Z",
        "num_classes": len(train_ds.classes),
        "classes": train_ds.classes,
        "best_val_accuracy": best_acc,
        "confusion_matrix": best_cm,
        "training_history": history,
    }
    (artifacts_dir / "training_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent
    result = train_food_model(data_dir=base / "data" / "processed", artifacts_dir=base / "artifacts")
    print(f"Training complete. Best Val Accuracy: {result['best_val_accuracy']:.4f}")
