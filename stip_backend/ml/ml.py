import numpy as np
import pandas as pd
import os

from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, classification_report

DATA_FILE = "stip_backend/ml/synthetic_logistic_regression_data.csv"
REPORT_OUTPUT_FILE = "stip_backend/ml/classification_report.csv"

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

model = LogisticRegression(max_iter=10000, solver='liblinear', random_state=42)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)
print(f"Model Accuracy: {accuracy:.4f}\n")
classification_report = classification_report(y_test, y_pred, output_dict=True)
print(f"\nClassification Report:\n{classification_report}")

report_df = pd.DataFrame(classification_report).transpose()
report_df.to_csv(REPORT_OUTPUT_FILE)
