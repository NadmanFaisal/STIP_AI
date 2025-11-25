from sklearn.metrics import accuracy_score
import xgboost as xgb
from sklearn.model_selection import train_test_split
import numpy as np
import matplotlib.pyplot as plt
import pandas as pd
import os

TEST_SPLIT = 0.2
VALIDATION_SPLIT = 0.25

# read file
def resolve_abs_path() -> str:
    return os.path.dirname(os.path.abspath(__file__))

script_dir = resolve_abs_path()
relative_data_path = f"../raw/static/sl_gtfs/2024-01-01"
directory_path = os.path.join(script_dir, relative_data_path)

# Create dataframe
df = pd.read_csv(f'{directory_path}/bus_data_with_delays_2024-01-01.csv')

# load and split data
def load_and_split_data(target_col: str):

    y = df[target_col]
    X = df.drop(columns=[target_col])
    X_train, X_val, y_train, y_val = train_test_split(X_temp, y_temp, test_size=VALIDATION_SPLIT, random_state=RANDOM_SEED)
    
