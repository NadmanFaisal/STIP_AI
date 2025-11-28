# Code inspired by: https://www.geeksforgeeks.org/machine-learning/implementation-of-xgboost-extreme-gradient-boosting/

from sklearn.metrics import accuracy_score
import xgboost as xgb
from sklearn.model_selection import train_test_split
import numpy as np
import matplotlib.pyplot as plt
import pandas as pd
import os
import joblib
import sqlite3

# 20% of the total data is split for testing and 20% is used for validation 
TEST_SPLIT = 0.2
VALIDATION_SPLIT = 0.25
RANDOM_SEED = 42
TARGET_COLUMN = 'ground_truth'

MODEL_OUTPUT_FILE = "stip_backend/ml_service/api/ml/xgboost_model.joblib"

# Resolves the abosolute path
def resolve_abs_path() -> str:
    current = os.path.abspath(__file__)
    return os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(current)))))

# Locates the directory where the "db.sqlite3" is present and returns the path of the database as a string
def locate_sqlite_db_path() : 
    script_dir = resolve_abs_path()
    relative_data_path = f"stip_backend/data/"
    directory_path = os.path.join(script_dir, relative_data_path)
    return f'{directory_path}/db.sqlite3'

# Establishes an sqlite connection and then reads the data into the dataframe
# This function returns the dataframe
def load_sqlite_into_dataframe():
    db_path = locate_sqlite_db_path()
    connection = sqlite3.connect(db_path)
    dataframe = pd.read_sql_query("SELECT * FROM bus_data", connection)
    dataframe = dataframe.drop(columns=["date"])
    return dataframe

# Takes the training data and removes the ground_truth column from the X dataframe.
# Then the data is split into 20% Testing, 20% Validation, and 60% Training.
def load_and_split_data(df, target_col):

    y = df[target_col]
    X = df.drop(columns=[target_col])
    
    X_temp, X_test, y_temp, y_test = train_test_split(X, y, test_size=TEST_SPLIT, random_state=RANDOM_SEED)
    X_train, X_val, y_train, y_val = train_test_split(X_temp, y_temp, test_size=VALIDATION_SPLIT, random_state=RANDOM_SEED)


    xgb_train = xgb.DMatrix(X_train, y_train)
    xgb_val = xgb.DMatrix(X_val, y_val)
    xgb_test = xgb.DMatrix(X_test, y_test)
    
    return xgb_train, xgb_test, xgb_val, y_test, y_val

# This function trains the XGboost model, and performs 50 boosting grounds. After training the model is saved into the model output file.
def train_model(xgb_train):
    
    params = {
        'objective': 'binary:logistic',
        'max_depth': 3,
        'learning_rate': 0.1,
    }
    number_of_boosting_rounds = 50
    model = xgb.train(params=params, dtrain=xgb_train, num_boost_round= number_of_boosting_rounds)

    joblib.dump(model, MODEL_OUTPUT_FILE)
    print(f"Model successfully saved to '{MODEL_OUTPUT_FILE}'")
    return model

# This function evaluates how accurate the logistic models predictions are to the actual ground_truth values
def predict_logistic_model(model, xgb_test, y_test):
    preds = model.predict(xgb_test)
    preds = np.round(preds)
    accuracy= accuracy_score(y_test,preds)
    print('Accuracy of the model is:', accuracy*100)


def pipeline():
    df = load_sqlite_into_dataframe()
    xgb_train, xgb_test, xgb_val, y_test, y_val = load_and_split_data(df,TARGET_COLUMN)
    model = train_model(xgb_train)
    print("Validation Accuracy:")
    predict_logistic_model(model, xgb_val, y_val)
    print("Test Accuracy:")
    predict_logistic_model(model, xgb_test, y_test)

if __name__ == "__main__":
    pipeline()


    
    
