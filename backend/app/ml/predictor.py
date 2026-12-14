import os
import joblib
import numpy as np
from typing import Dict, List, Any, Tuple

# Path to the trained model
MODEL_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(MODEL_DIR, "models", "disruption_model.joblib")

class MLPredictor:
    def __init__(self):
        self.model = None
        self.load_model()

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
                print(f"ML Model loaded successfully from {MODEL_PATH}")
            except Exception as e:
                print(f"Error loading ML model from {MODEL_PATH}: {e}. Falling back to rule-based evaluation.")
                self.model = None
        else:
            print(f"ML Model file not found at {MODEL_PATH}. Using rule-based fallback model.")
            self.model = None

    def predict_disruption(self, features: Dict[str, Any]) -> Tuple[float, str, List[str]]:
        """
        Accepts road segment features and returns:
        - probability (float)
        - risk_category (str)
        - contributing_factors (List[str])
        """
        rainfall = features.get("rainfall_last_24h", 0.0)
        forecast = features.get("forecast_rainfall_next_24h", 0.0)
        # road_condition mapping: Excellent=1, Good=2, Fair=3, Poor=4, Severely Damaged=5
        cond_str = features.get("road_condition", "Good")
        cond_map = {"Excellent": 1, "Good": 2, "Fair": 3, "Poor": 4, "Severely Damaged": 5}
        road_index = cond_map.get(cond_str, 2)
        
        terrain = features.get("terrain_difficulty", 1.0)
        landslides = features.get("landslide_history_count", 0)
        floods = features.get("flood_history_count", 0)
        bridge = features.get("bridge_status_score", 100.0)

        factors = []
        if (rainfall + forecast) > 120:
            factors.append("Extreme Rainfall / Monsoon Flood Warnings")
        elif (rainfall + forecast) > 60:
            factors.append("Moderate Rainfall on Hilly Roadway")
            
        if terrain >= 4.0:
            factors.append("High Mountain Terrain / Slope Vulnerability")
            
        if landslides > 10:
            factors.append("High Historical Landslide Frequency")
        if floods > 5:
            factors.append("Prone to Flash Floods / Low-Lying Region")
            
        if road_index >= 4:
            factors.append("Degraded / Severely Damaged Road Surface")
        if bridge < 60.0:
            factors.append("Weak Bridge Construction / Alert Rating")

        if self.model is not None:
            try:
                # Order of features used in training:
                # ['rainfall_last_24h', 'forecast_rainfall_next_24h', 'road_condition_index', 
                #  'terrain_difficulty', 'landslide_history_count', 'flood_history_count', 'bridge_status_score']
                input_data = np.array([[
                    rainfall,
                    forecast,
                    road_index,
                    terrain,
                    landslides,
                    floods,
                    bridge
                ]])
                prob = float(self.model.predict_proba(input_data)[0][1])
            except Exception as e:
                print(f"Prediction failed, using fallback: {e}")
                prob = self._fallback_probability(rainfall, forecast, road_index, terrain, landslides, floods, bridge)
        else:
            prob = self._fallback_probability(rainfall, forecast, road_index, terrain, landslides, floods, bridge)

        # Categorize
        if prob < 0.25:
            category = "Low"
        elif prob < 0.55:
            category = "Medium"
        elif prob < 0.80:
            category = "High"
        else:
            category = "Critical"

        if not factors:
            factors.append("Standard road dynamics")

        return prob, category, factors

    def _fallback_probability(self, rain, forecast, road_idx, terrain, landslides, floods, bridge) -> float:
        base = 0.05
        # Landslide risk component
        landslide = ((rain + forecast) / 300.0) * (terrain / 5.0) * (1 + landslides / 10.0)
        # Flood risk component
        flood = ((rain + forecast) / 300.0) * ((6.0 - terrain) / 5.0) * (1 + floods / 5.0)
        # Structural component
        structural = (road_idx / 5.0) * 0.15 + (100.0 - bridge) / 100.0 * 0.25
        
        prob = base + landslide * 0.45 + flood * 0.35 + structural * 0.20
        return float(np.clip(prob, 0.0, 1.0))

    def calculate_eta_delay(self, base_time_mins: int, distance_km: float, 
                             traffic_multiplier: float, weather_condition: str,
                             road_condition: str, risk_score: float) -> Tuple[int, int]:
        """
        Calculates travel time expansion based on weather, road surface and ML risk scores.
        Returns:
        - final_eta_minutes (int)
        - delay_minutes (int)
        """
        # Weather delay factor
        w_factor = 1.0
        if weather_condition.lower() == "heavy rain":
            w_factor = 1.6
        elif weather_condition.lower() == "rain":
            w_factor = 1.25
            
        # Road condition factor
        cond_map = {"Excellent": 1.0, "Good": 1.1, "Fair": 1.25, "Poor": 1.5, "Severely Damaged": 2.0}
        r_factor = cond_map.get(road_condition, 1.1)
        
        # Traffic multiplier is directly applied
        t_factor = max(1.0, traffic_multiplier)
        
        # Risk factor delay (precautionary slow downs)
        risk_factor = 1.0 + (risk_score * 0.4)
        
        # Compute expanded time
        total_time = int(base_time_mins * w_factor * r_factor * t_factor * risk_factor)
        delay = max(0, total_time - base_time_mins)
        
        return total_time, delay

# Instantiated singleton predictor
predictor = MLPredictor()
