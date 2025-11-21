import numpy as np
import pandas as pd
import os

from sklearn.model_selection import train_test_split

DATA_FILE = "stip_backend/ml/synthetic_logistic_regression_data.csv"

if not os.path.exists(DATA_FILE):
    print(f"No file or dir {DATA_FILE} exists")

data = pd.read_csv(DATA_FILE)
print("Loaded data head preview:\n", data.head())

y = data["is_late"]
X = data.drop(columns=["is_late"])

print("y preview:\n", y.head())
print("X preview:\n", X.head())

print(f"Dataset loaded with {len(data)} samples and {X.shape[1]} features.")
print(f"Feature set (X) column names: {X.columns.tolist()}")
print("Datasets loaded!")

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)
print(f"\nTraining on {len(X_train)} samples, testing on {len(X_test)} samples.")
