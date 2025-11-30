from .xgmodels import train_xgb_models
from pathlib import Path

# This will be the function that will be used in Django, 
# it generally outputs a model name + version and calls the XGBoost training function

def train_models_for_name(model_name: str, version: int) -> dict:
    base_dir = Path("ml_artifacts") / model_name / f"v{version}"
    return train_xgb_models(str(base_dir))
