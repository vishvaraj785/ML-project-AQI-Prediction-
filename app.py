from flask import Flask, request, jsonify, render_template
import joblib
import numpy as np
from flask_cors import CORS
import os

# ✅ CREATE APP ONLY ONCE
app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)

# ✅ LOAD MODELS
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

dt = joblib.load(os.path.join(BASE_DIR, "models/aqi_model_decision_tree.pkl"))
rf = joblib.load(os.path.join(BASE_DIR, "models/aqi_model_random_forest.pkl"))
lr = joblib.load(os.path.join(BASE_DIR, "models/aqi_model_linear_regression.pkl"))
clf = joblib.load(os.path.join(BASE_DIR, "models/aqi_classifier.pkl"))

# ✅ HOME ROUTE (LOAD FRONTEND)
@app.route("/")
def home():
    return render_template("index.html")

# ✅ PREDICT ROUTE
@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json

        features = np.array([[ 
            float(data.get('pm25', 0)),
            float(data.get('pm10', 0)),
            float(data.get('temperature', 0)),
            float(data.get('humidity', 0)),
            float(data.get('wind_speed', 0)),
            float(data.get('visibility', 0)),
            float(data.get('hour', 0)),        
            float(data.get('month', 0)),  
            float(data.get('is_weekend', 0))
        ]])

        model_type = data.get('model')

        if model_type == "Linear Regression":
            pred = lr.predict(features)[0]
        elif model_type == "Random Forest":
            pred = rf.predict(features)[0]
        elif model_type == "Decision Tree":
            pred = dt.predict(features)[0]
        else:
            return jsonify({"error": "Invalid model selected"}), 400

        return jsonify({"aqi": int(pred)})

    except Exception as e:
        print("ERROR:", e)
        return jsonify({"error": str(e)}), 500

# ✅ CLASSIFY ROUTE
@app.route('/classify', methods=['POST'])
def classify():
    try:
        data = request.json

        features = np.array([[ 
            float(data.get('pm25', 0)),
            float(data.get('pm10', 0)),
            float(data.get('co', 0)),
            float(data.get('no2', 0)),
            float(data.get('temperature', 0)),
            float(data.get('humidity', 0))
        ]])

        pred = clf.predict(features)[0]

        if hasattr(clf, "predict_proba"):
            prob = np.max(clf.predict_proba(features)) * 100
        else:
            prob = 85.0 

        return jsonify({
            "category": str(pred),
            "confidence": round(prob, 2)
        })

    except Exception as e:
        print("CLASSIFY ERROR:", e)
        return jsonify({"error": str(e)}), 500

# ✅ RENDER PORT FIX
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))
    app.run(host="0.0.0.0", port=port)