import numpy as np
import pandas as pd
import os

DATA_FILE = "stip_backend/ml/synthetic_logistic_regression_data.csv"

if not os.path.exists(DATA_FILE):
    print(f"No file or dir {DATA_FILE} exists")

data = pd.read_csv(DATA_FILE)
print("Loaded data head preview:\n", data.head())
