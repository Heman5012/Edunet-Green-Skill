"""
Flask Backend for AI Green Score Benchmarking System
Run: python app.py
"""

from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from dataclasses import dataclass, asdict
from typing import Dict, List
import math
import json

app = Flask(__name__)
CORS(app)  # Enable CORS for API requests


@dataclass
class ModelMetrics:
    """Metrics for AI model performance and environmental impact"""
    name: str
    accuracy: float
    inference_time_ms: float
    training_time_hours: float
    model_size_mb: float
    parameters_millions: float
    power_consumption_watts: float
    carbon_intensity_region: str = "US"


@dataclass
class EnvironmentalImpact:
    """Environmental impact calculations"""
    energy_per_inference_kwh: float
    training_energy_kwh: float
    total_energy_kwh: float
    carbon_emissions_kg: float
    green_score: float
    efficiency_rating: str


class GreenScoreCalculator:
    """Calculate standardized green scores for AI models"""
    
    CARBON_INTENSITY = {
        "US": 0.386,
        "EU": 0.255,
        "NORDIC": 0.045,
        "CHINA": 0.555,
        "INDIA": 0.708,
        "GLOBAL_AVG": 0.475
    }
    
    def __init__(self):
        self.baseline_energy = 1.0
        
    def calculate_energy_consumption(self, metrics: ModelMetrics) -> Dict[str, float]:
        """Calculate total energy consumption"""
        inference_energy_kwh = (metrics.power_consumption_watts * 
                                (metrics.inference_time_ms / 1000) / 3600)
        training_energy_kwh = (metrics.power_consumption_watts * 
                               metrics.training_time_hours)
        total_energy_kwh = training_energy_kwh + (inference_energy_kwh * 1_000_000)
        
        return {
            "inference_per_query": inference_energy_kwh,
            "training_total": training_energy_kwh,
            "total_with_1m_inferences": total_energy_kwh
        }
    
    def calculate_carbon_footprint(self, metrics: ModelMetrics, 
                                   energy: Dict[str, float]) -> float:
        """Calculate carbon emissions in kg CO2"""
        carbon_intensity = self.CARBON_INTENSITY.get(
            metrics.carbon_intensity_region, 
            self.CARBON_INTENSITY["GLOBAL_AVG"]
        )
        total_carbon_kg = energy["total_with_1m_inferences"] * carbon_intensity
        return total_carbon_kg
    
    def calculate_green_score(self, metrics: ModelMetrics, 
                             carbon_kg: float) -> float:
        """Calculate green score (0-100, higher is better)"""
        energy = self.calculate_energy_consumption(metrics)
        energy_score = 100 / (1 + math.log10(1 + energy["total_with_1m_inferences"]))
        
        param_efficiency = (metrics.accuracy / 100) / (1 + math.log10(metrics.parameters_millions))
        efficiency_score = min(100, param_efficiency * 100)
        
        carbon_score = 100 / (1 + math.log10(1 + carbon_kg))
        
        green_score = (
            0.40 * energy_score +
            0.30 * efficiency_score +
            0.30 * carbon_score
        )
        
        return round(green_score, 2)
    
    def get_efficiency_rating(self, green_score: float) -> str:
        """Get letter grade for efficiency"""
        if green_score >= 80:
            return "A+ (Excellent)"
        elif green_score >= 70:
            return "A (Very Good)"
        elif green_score >= 60:
            return "B (Good)"
        elif green_score >= 50:
            return "C (Average)"
        elif green_score >= 40:
            return "D (Below Average)"
        else:
            return "F (Poor)"
    
    def evaluate_model(self, metrics: ModelMetrics) -> EnvironmentalImpact:
        """Complete environmental impact evaluation"""
        energy = self.calculate_energy_consumption(metrics)
        carbon_kg = self.calculate_carbon_footprint(metrics, energy)
        green_score = self.calculate_green_score(metrics, carbon_kg)
        rating = self.get_efficiency_rating(green_score)
        
        return EnvironmentalImpact(
            energy_per_inference_kwh=energy["inference_per_query"],
            training_energy_kwh=energy["training_total"],
            total_energy_kwh=energy["total_with_1m_inferences"],
            carbon_emissions_kg=carbon_kg,
            green_score=green_score,
            efficiency_rating=rating
        )


# Initialize calculator
calculator = GreenScoreCalculator()

# Store models in memory (use database in production)
models_database = [
    {
        "name": "EfficientNet-B0",
        "accuracy": 77.1,
        "inferenceTime": 15.2,
        "trainingTime": 24,
        "modelSize": 21,
        "parameters": 5.3,
        "powerConsumption": 150,
        "region": "EU"
    },
    {
        "name": "ResNet-50",
        "accuracy": 76.5,
        "inferenceTime": 32.1,
        "trainingTime": 48,
        "modelSize": 98,
        "parameters": 25.6,
        "powerConsumption": 250,
        "region": "US"
    },
    {
        "name": "Large-Transformer-XL",
        "accuracy": 89.3,
        "inferenceTime": 256.7,
        "trainingTime": 2400,
        "modelSize": 5400,
        "parameters": 1300,
        "powerConsumption": 400,
        "region": "US"
    },
    {
        "name": "MobileNet-V3",
        "accuracy": 75.2,
        "inferenceTime": 8.3,
        "trainingTime": 12,
        "modelSize": 5.4,
        "parameters": 2.5,
        "powerConsumption": 100,
        "region": "NORDIC"
    },
    {
        "name": "GPT-Style-Medium",
        "accuracy": 85.7,
        "inferenceTime": 89.4,
        "trainingTime": 720,
        "modelSize": 1450,
        "parameters": 345,
        "powerConsumption": 350,
        "region": "GLOBAL_AVG"
    }
]


def model_dict_to_metrics(model_dict: dict) -> ModelMetrics:
    """Convert dictionary to ModelMetrics object"""
    return ModelMetrics(
        name=model_dict["name"],
        accuracy=model_dict["accuracy"],
        inference_time_ms=model_dict["inferenceTime"],
        training_time_hours=model_dict["trainingTime"],
        model_size_mb=model_dict["modelSize"],
        parameters_millions=model_dict["parameters"],
        power_consumption_watts=model_dict["powerConsumption"],
        carbon_intensity_region=model_dict["region"]
    )


# ============================================================================
# ROUTES
# ============================================================================

@app.route('/')
def index():
    """Serve the main HTML page"""
    return render_template('index.html')


@app.route('/api/models', methods=['GET'])
def get_models():
    """Get all models with their green scores"""
    results = []
    
    for model_dict in models_database:
        metrics = model_dict_to_metrics(model_dict)
        impact = calculator.evaluate_model(metrics)
        
        results.append({
            "model": model_dict,
            "impact": asdict(impact)
        })
    
    # Sort by green score (descending)
    results.sort(key=lambda x: x["impact"]["green_score"], reverse=True)
    
    return jsonify({
        "success": True,
        "models": results,
        "total": len(results)
    })


@app.route('/api/models/add', methods=['POST'])
def add_model():
    """Add a new model and calculate its green score"""
    try:
        data = request.json
        
        # Validate required fields
        required_fields = ["name", "accuracy", "inferenceTime", "trainingTime", 
                          "modelSize", "parameters", "powerConsumption", "region"]
        
        for field in required_fields:
            if field not in data:
                return jsonify({
                    "success": False,
                    "error": f"Missing required field: {field}"
                }), 400
        
        # Add to database
        models_database.append(data)
        
        # Calculate impact
        metrics = model_dict_to_metrics(data)
        impact = calculator.evaluate_model(metrics)
        
        return jsonify({
            "success": True,
            "message": f"Model '{data['name']}' added successfully",
            "model": data,
            "impact": asdict(impact)
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/api/models/evaluate', methods=['POST'])
def evaluate_model():
    """Evaluate a model without saving it"""
    try:
        data = request.json
        metrics = model_dict_to_metrics(data)
        impact = calculator.evaluate_model(metrics)
        
        return jsonify({
            "success": True,
            "impact": asdict(impact)
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/api/models/update', methods=['PUT'])
def update_model():
    """Update an existing model"""
    try:
        data = request.json
        old_name = data.get('oldName')
        
        # Find and update the model
        for i, model in enumerate(models_database):
            if model['name'] == old_name:
                models_database[i] = {
                    "name": data['name'],
                    "accuracy": data['accuracy'],
                    "inferenceTime": data['inferenceTime'],
                    "trainingTime": data['trainingTime'],
                    "modelSize": data['modelSize'],
                    "parameters": data['parameters'],
                    "powerConsumption": data['powerConsumption'],
                    "region": data['region']
                }
                
                # Calculate new impact
                metrics = model_dict_to_metrics(models_database[i])
                impact = calculator.evaluate_model(metrics)
                
                return jsonify({
                    "success": True,
                    "message": f"Model updated successfully",
                    "model": models_database[i],
                    "impact": asdict(impact)
                })
        
        return jsonify({
            "success": False,
            "error": f"Model '{old_name}' not found"
        }), 404
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/api/models/delete/<model_name>', methods=['DELETE'])
def delete_model(model_name):
    """Delete a model by name"""
    global models_database
    
    initial_count = len(models_database)
    models_database = [m for m in models_database if m["name"] != model_name]
    
    if len(models_database) < initial_count:
        return jsonify({
            "success": True,
            "message": f"Model '{model_name}' deleted successfully"
        })
    else:
        return jsonify({
            "success": False,
            "error": f"Model '{model_name}' not found"
        }), 404


@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get overall statistics"""
    if not models_database:
        return jsonify({
            "success": True,
            "stats": {
                "total_models": 0,
                "avg_green_score": 0,
                "total_carbon": 0,
                "total_energy": 0
            }
        })
    
    total_green_score = 0
    total_carbon = 0
    total_energy = 0
    
    for model_dict in models_database:
        metrics = model_dict_to_metrics(model_dict)
        impact = calculator.evaluate_model(metrics)
        
        total_green_score += impact.green_score
        total_carbon += impact.carbon_emissions_kg
        total_energy += impact.total_energy_kwh
    
    return jsonify({
        "success": True,
        "stats": {
            "total_models": len(models_database),
            "avg_green_score": round(total_green_score / len(models_database), 2),
            "total_carbon": round(total_carbon, 2),
            "total_energy": round(total_energy, 2)
        }
    })


@app.route('/api/carbon-intensity', methods=['GET'])
def get_carbon_intensity():
    """Get carbon intensity values for all regions"""
    return jsonify({
        "success": True,
        "carbon_intensity": calculator.CARBON_INTENSITY
    })


@app.route('/api/export', methods=['GET'])
def export_data():
    """Export all models data as JSON"""
    results = []
    
    for model_dict in models_database:
        metrics = model_dict_to_metrics(model_dict)
        impact = calculator.evaluate_model(metrics)
        
        results.append({
            "model": model_dict,
            "impact": asdict(impact)
        })
    
    return jsonify({
        "success": True,
        "data": results,
        "export_date": "2025-10-22"
    })


if __name__ == '__main__':
    print("=" * 60)
    print("🌿 AI Green Score Benchmarking System")
    print("=" * 60)
    print("Server starting at: http://localhost:5000")
    print("API Endpoints:")
    print("  GET  /api/models           - Get all models")
    print("  POST /api/models/add       - Add new model")
    print("  POST /api/models/evaluate  - Evaluate model")
    print("  GET  /api/stats            - Get statistics")
    print("=" * 60)
    
    app.run(debug=True, host='0.0.0.0', port=5000)