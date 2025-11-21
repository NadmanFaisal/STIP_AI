import numpy as np
import pandas as pd
import os

from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

DATA_FILE = "stip_backend/ml/synthetic_logistic_regression_data.csv"
REPORT_OUTPUT_FILE = "stip_backend/ml/classification_report.csv"
RANDOM_SEED = 42
TARGET_COLUMN = 'is_late'
MAX_ITERATIONS = 10000

def load_and_split_data(data_path: str, target_col: str, test_size: float):
    if not os.path.exists(data_path):
        print(f"Error: Dataset file not found at '{data_path}'.")
        exit()

    data = pd.read_csv(data_path)

    y = data[target_col]
    X = data.drop(columns=[target_col])

    print(f"Dataset loaded with {len(data)} samples and {X.shape[1]} features.")
    print(f"Feature X columns:\n{X.columns.tolist()}")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size, random_state=RANDOM_SEED)
    print(f"\nTraining on {len(X_train)} samples, testing on {len(X_test)} samples.")
    
    return X_train, X_test, y_train, y_test


def train_model(X_train: pd.DataFrame, y_train: pd.Series) -> LogisticRegression:
    print("\nTraining logistic regression model")
    
    model = LogisticRegression(max_iter=MAX_ITERATIONS, solver='liblinear', random_state=RANDOM_SEED)
    model.fit(X_train, y_train)
    
    print("Training logistic regression complete.")
    
    return model


def evaluate_and_save_report(model: LogisticRegression, X_test: pd.DataFrame, y_test: pd.Series, report_path: str) -> None:
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    
    print("\nModel Evaluation")
    print(f"Model Accuracy: {accuracy:.4f}")

    report_dict = classification_report(y_test, y_pred, output_dict=True)
    report_df = pd.DataFrame(report_dict).transpose()
    
    print(f"\nClassification Report:\n{report_df}")

    report_df.to_csv(report_path)
    print(f"\nClassification report saved to '{report_path}'!")


def pipeline():
    X_train, X_test, y_train, y_test = load_and_split_data(DATA_FILE, TARGET_COLUMN, 0.3)
    model = train_model(X_train, y_train)
    evaluate_and_save_report(model, X_test, y_test, REPORT_OUTPUT_FILE)


if __name__ == "__main__":
    pipeline()
