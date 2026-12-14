import os
import sys
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
import joblib

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def generate_synthetic_data(num_samples=5000, random_seed=42):
    np.random.seed(random_seed)
    
    # 1. Features
    rainfall_last_24h = np.random.uniform(0, 150, num_samples) # mm
    forecast_rainfall_next_24h = np.random.uniform(0, 150, num_samples) # mm
    road_condition_index = np.random.randint(1, 6, num_samples) # 1: Excellent, 5: Severely Damaged
    terrain_difficulty = np.random.uniform(1.0, 5.0, num_samples) # 1: Flat, 5: High Mountains
    landslide_history_count = np.random.randint(0, 25, num_samples)
    flood_history_count = np.random.randint(0, 15, num_samples)
    bridge_status_score = np.random.uniform(20.0, 100.0, num_samples) # Low is structurally weak
    
    # 2. Define risk rules to calculate probability
    # Base risk is low
    prob = 0.05
    
    # Multipliers & Additive terms
    # High rainfall combined with steep terrain (Landslide)
    landslide_risk = (rainfall_last_24h + forecast_rainfall_next_24h) / 300.0 * (terrain_difficulty / 5.0) * (1 + landslide_history_count / 10.0)
    # High rainfall in flood-prone flat areas
    flood_risk = (rainfall_last_24h + forecast_rainfall_next_24h) / 300.0 * (6.0 - terrain_difficulty) / 5.0 * (1 + flood_history_count / 5.0)
    # Poor road condition and failing bridge status
    structural_risk = (road_condition_index / 5.0) * 0.15 + (100.0 - bridge_status_score) / 100.0 * 0.25
    
    total_prob = prob + landslide_risk * 0.45 + flood_risk * 0.35 + structural_risk * 0.20
    total_prob = np.clip(total_prob, 0.0, 1.0)
    
    # Target label: Disrupted or Not
    is_disrupted = np.random.binomial(1, total_prob)
    
    # Construct DataFrame
    df = pd.DataFrame({
        'rainfall_last_24h': rainfall_last_24h,
        'forecast_rainfall_next_24h': forecast_rainfall_next_24h,
        'road_condition_index': road_condition_index,
        'terrain_difficulty': terrain_difficulty,
        'landslide_history_count': landslide_history_count,
        'flood_history_count': flood_history_count,
        'bridge_status_score': bridge_status_score,
        'is_disrupted': is_disrupted
    })
    
    return df

def train_model():
    print("Generating synthetic road disruption dataset (NER geography model)...")
    df = generate_synthetic_data(num_samples=5000)
    
    X = df.drop(columns=['is_disrupted'])
    y = df['is_disrupted']
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print(f"Data split: Train={len(X_train)} samples, Test={len(X_test)} samples.")
    print(f"Disruption frequency: {y.mean() * 100:.2f}% of segments are vulnerable.")
    
    # Create Pipeline with Scaler and Random Forest
    pipeline = Pipeline([
        ('scaler', StandardScaler()),
        ('classifier', RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42))
    ])
    
    print("Training Random Forest Classifier...")
    pipeline.fit(X_train, y_train)
    
    train_acc = pipeline.score(X_train, y_train)
    test_acc = pipeline.score(X_test, y_test)
    
    print(f"Training Accuracy: {train_acc*100:.2f}%")
    print(f"Testing Accuracy: {test_acc*100:.2f}%")
    
    # Save model pipeline
    model_dir = os.path.join("app", "ml", "models")
    os.makedirs(model_dir, exist_ok=True)
    model_path = os.path.join(model_dir, "disruption_model.joblib")
    
    joblib.dump(pipeline, model_path)
    print(f"Model successfully saved to: {model_path}")

if __name__ == "__main__":
    train_model()
