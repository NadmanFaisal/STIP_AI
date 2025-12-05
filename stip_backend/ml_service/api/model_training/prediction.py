import joblib
import numpy as np
import xgboost as xgb
import pandas as pd 

logistic_model = None
regression_model = None

def load_models(regression_path: str, logistic_path: str):
    global logistic_model, regression_model
    if logistic_model is None:
        logistic_model = joblib.load(logistic_path)
    if regression_model is None:
        regression_model = joblib.load(regression_path)

def predict_bus_delay(row: dict):
    df = pd.DataFrame([row])
    xgb_input = xgb.DMatrix(df)
    confidence_score = logistic_model.predict(xgb_input)[0]
    logistic_prediction = int(np.round(confidence_score))
    regression_delay = float(regression_model.predict(xgb_input)[0])
    confidence_score = f"{confidence_score * 100}%"

    return{
        "is_late": logistic_prediction,
        "confidence_score": confidence_score,
        "predicted_delay_seconds": regression_delay
    }

def predict_multiple(rows:list):
    results = {}
    for row in rows:
        route_id = str(row["route_id"])
        results[route_id] = predict_bus_delay(row)
    
    return results

