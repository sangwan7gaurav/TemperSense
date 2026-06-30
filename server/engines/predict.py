import sys
import json
import joblib
import pandas as pd
import numpy as np
import os
import warnings

# Ignore warnings from scikit-learn or xgboost
warnings.filterwarnings("ignore")

RISK_LABELS = ['genuine', 'low', 'medium', 'high', 'critical']
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(SCRIPT_DIR, '..', 'models')

def main():
    try:
        # Read input from stdin
        input_data = sys.stdin.read().strip()
        if not input_data:
            print(json.dumps({"error": "No input data provided"}))
            return
            
        data = json.loads(input_data)
        model_path = data.get("model_path")
        features_dict = data.get("features")
        
        if not model_path or not features_dict:
            print(json.dumps({"error": "Missing model_path or features"}))
            return
            
        # Load the binary XGBoost model
        model = joblib.load(model_path)
        
        # Prepare DataFrame
        df = pd.DataFrame([features_dict])
        
        # Ensure correct column order
        if hasattr(model, 'feature_names_in_'):
            df = df[model.feature_names_in_]
            
        # Binary prediction
        prob = float(model.predict_proba(df)[0][1])
        
        result = {
            "fraud_probability": prob,
            "binary_prediction": int(prob >= 0.5)
        }
        
        # Try multiclass risk model if it exists
        risk_model_path = os.path.join(MODEL_DIR, 'risk_model.pkl')
        if os.path.exists(risk_model_path):
            try:
                risk_model = joblib.load(risk_model_path)
                risk_df = pd.DataFrame([features_dict])
                if hasattr(risk_model, 'feature_names_in_'):
                    risk_df = risk_df[risk_model.feature_names_in_]
                
                risk_proba = risk_model.predict_proba(risk_df)[0]
                risk_pred = int(np.argmax(risk_proba))
                
                result["risk_level"] = RISK_LABELS[risk_pred] if risk_pred < len(RISK_LABELS) else "unknown"
                result["risk_probabilities"] = {
                    RISK_LABELS[i]: float(p) for i, p in enumerate(risk_proba) if i < len(RISK_LABELS)
                }
            except Exception as e:
                result["risk_model_error"] = str(e)
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))

if __name__ == "__main__":
    main()
