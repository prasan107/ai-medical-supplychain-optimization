import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import warnings
warnings.filterwarnings("ignore")


class DisruptionPredictionModel:
    """
    Predict potential supply chain disruptions using Random Forest
    
    Features:
    - Predicts likelihood of disruption (Low/Medium/High)
    - Considers environmental factors, supplier reliability, transit conditions
    - Provides risk scores and early warning signals
    """
    
    def __init__(self, n_estimators=100):
        """
        Initialize disruption prediction model
        
        Args:
            n_estimators: Number of trees in the random forest
        """
        self.model = RandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=10,
            random_state=42,
            class_weight='balanced'
        )
        self.label_encoder = LabelEncoder()
        self.is_trained = False
        self.feature_columns = []
        
        # Risk levels
        self.risk_levels = ['Low', 'Medium', 'High']
    
    def train(self, historical_data):
        """
        Train the disruption prediction model
        
        Args:
            historical_data: DataFrame with features and 'disruption_risk' column
                Required columns:
                - delay_history: Number of past delays
                - supplier_reliability: Reliability score (0-1)
                - transit_distance: Distance in km
                - weather_condition: Weather code (0=good, 1=moderate, 2=severe)
                - order_urgency: Urgency level (0=low, 1=medium, 2=high)
                - inventory_level: Current inventory percentage
                - disruption_risk: Target variable ('Low', 'Medium', 'High')
        """
        if 'disruption_risk' not in historical_data.columns:
            raise ValueError("Training data must include 'disruption_risk' column")
        
        # Prepare features
        self.feature_columns = [col for col in historical_data.columns if col != 'disruption_risk']
        X = historical_data[self.feature_columns]
        
        # Encode target labels
        y = self.label_encoder.fit_transform(historical_data['disruption_risk'])
        
        # Train model
        self.model.fit(X, y)
        self.is_trained = True
        
        print("✓ Disruption prediction model trained successfully")
        print(f"  - Features used: {len(self.feature_columns)}")
        print(f"  - Classes: {list(self.label_encoder.classes_)}")
    
    def predict(self, features_dict):
        """
        Predict disruption risk for given features
        
        Args:
            features_dict: Dict with feature values
                {
                    'delay_history': 2,
                    'supplier_reliability': 0.85,
                    'transit_distance': 350,
                    'weather_condition': 1,
                    'order_urgency': 2,
                    'inventory_level': 0.3
                }
        
        Returns:
            Dict with:
            - risk_level: 'Low', 'Medium', or 'High'
            - risk_score: Probability (0-1)
            - probabilities: Dict of all class probabilities
        """
        if not self.is_trained:
            print("Warning: Model not trained. Using heuristic prediction.")
            return self._heuristic_prediction(features_dict)
        
        # Create DataFrame with features
        df = pd.DataFrame([features_dict])
        
        # Ensure all required features are present
        for col in self.feature_columns:
            if col not in df.columns:
                df[col] = 0  # Default value for missing features
        
        # Predict
        prediction = self.model.predict(df[self.feature_columns])[0]
        probabilities = self.model.predict_proba(df[self.feature_columns])[0]
        
        # Get risk level
        risk_level = self.label_encoder.inverse_transform([prediction])[0]
        
        # Create probability dict
        prob_dict = {
            self.label_encoder.classes_[i]: round(float(probabilities[i]), 3)
            for i in range(len(probabilities))
        }
        
        return {
            'risk_level': risk_level,
            'risk_score': round(float(max(probabilities)), 3),
            'probabilities': prob_dict,
            'feature_importance': self._get_feature_importance()
        }
    
    def predict_batch(self, features_df):
        """
        Predict disruption risk for multiple shipments
        
        Args:
            features_df: DataFrame with feature columns
        
        Returns:
            List of prediction dicts
        """
        if not self.is_trained:
            return [self._heuristic_prediction(row.to_dict()) 
                    for _, row in features_df.iterrows()]
        
        predictions = self.model.predict(features_df[self.feature_columns])
        probabilities = self.model.predict_proba(features_df[self.feature_columns])
        
        results = []
        for i, pred in enumerate(predictions):
            risk_level = self.label_encoder.inverse_transform([pred])[0]
            prob_dict = {
                self.label_encoder.classes_[j]: round(float(probabilities[i][j]), 3)
                for j in range(len(probabilities[i]))
            }
            
            results.append({
                'risk_level': risk_level,
                'risk_score': round(float(max(probabilities[i])), 3),
                'probabilities': prob_dict
            })
        
        return results
    
    def _heuristic_prediction(self, features_dict):
        """Fallback heuristic prediction when model not trained"""
        # Calculate risk score based on features
        risk_score = 0.0
        
        if 'delay_history' in features_dict:
            risk_score += features_dict['delay_history'] * 0.15
        
        if 'supplier_reliability' in features_dict:
            risk_score += (1 - features_dict['supplier_reliability']) * 0.3
        
        if 'weather_condition' in features_dict:
            risk_score += features_dict['weather_condition'] * 0.2
        
        if 'order_urgency' in features_dict:
            risk_score += features_dict['order_urgency'] * 0.15
        
        if 'inventory_level' in features_dict:
            if features_dict['inventory_level'] < 0.2:
                risk_score += 0.2
        
        # Clamp between 0 and 1
        risk_score = min(1.0, risk_score)
        
        # Determine risk level
        if risk_score > 0.7:
            risk_level = 'High'
        elif risk_score > 0.4:
            risk_level = 'Medium'
        else:
            risk_level = 'Low'
        
        return {
            'risk_level': risk_level,
            'risk_score': round(risk_score, 3),
            'probabilities': {
                'Low': round(1 - risk_score, 3),
                'Medium': round(min(risk_score * 0.5, 0.5), 3),
                'High': round(max(0, risk_score - 0.5), 3)
            },
            'feature_importance': {}
        }
    
    def _get_feature_importance(self):
        """Get feature importance from trained model"""
        if not self.is_trained or not hasattr(self.model, 'feature_importances_'):
            return {}
        
        importance_dict = {
            feature: round(float(importance), 3)
            for feature, importance in zip(self.feature_columns, self.model.feature_importances_)
        }
        
        # Sort by importance
        return dict(sorted(importance_dict.items(), key=lambda x: x[1], reverse=True))
    
    def get_early_warnings(self, shipments_data):
        """
        Analyze shipments and identify early warning signals
        
        Args:
            shipments_data: DataFrame with shipment features
        
        Returns:
            List of high-risk shipments with warnings
        """
        predictions = self.predict_batch(shipments_data)
        
        warnings = []
        for i, pred in enumerate(predictions):
            if pred['risk_level'] in ['High', 'Medium']:
                shipment_info = shipments_data.iloc[i].to_dict()
                warnings.append({
                    'shipment_id': shipment_info.get('shipment_id', i),
                    'risk_level': pred['risk_level'],
                    'risk_score': pred['risk_score'],
                    'recommended_action': self._get_recommended_action(pred, shipment_info)
                })
        
        # Sort by risk score (highest first)
        warnings.sort(key=lambda x: x['risk_score'], reverse=True)
        
        return warnings
    
    def _get_recommended_action(self, prediction, shipment_info):
        """Generate recommended action based on prediction and shipment info"""
        risk_level = prediction['risk_level']
        
        if risk_level == 'High':
            actions = []
            
            if shipment_info.get('supplier_reliability', 1) < 0.7:
                actions.append("Consider alternative supplier")
            
            if shipment_info.get('weather_condition', 0) >= 2:
                actions.append("Wait for better weather conditions")
            
            if shipment_info.get('inventory_level', 1) < 0.2:
                actions.append("Expedite delivery due to low inventory")
            
            if shipment_info.get('delay_history', 0) > 3:
                actions.append("Review supplier contract and performance")
            
            return " | ".join(actions) if actions else "Immediate monitoring required"
        
        elif risk_level == 'Medium':
            return "Increase monitoring frequency | Prepare contingency plan"
        
        else:
            return "Standard monitoring procedures"
    
    def simulate_mitigation_impact(self, features_dict, mitigation_strategy):
        """
        Simulate impact of mitigation strategies
        
        Args:
            features_dict: Current feature values
            mitigation_strategy: Dict with mitigation actions
                {
                    'improve_supplier_reliability': 0.2,  # +20%
                    'use_expedited_shipping': True,
                    'increase_inventory': 0.1  # +10%
                }
        
        Returns:
            Comparison of before/after risk levels
        """
        # Get baseline prediction
        baseline = self.predict(features_dict)
        
        # Apply mitigations
        mitigated_features = features_dict.copy()
        
        if 'improve_supplier_reliability' in mitigation_strategy:
            current = mitigated_features.get('supplier_reliability', 0.5)
            improvement = mitigation_strategy['improve_supplier_reliability']
            mitigated_features['supplier_reliability'] = min(1.0, current + improvement)
        
        if mitigation_strategy.get('use_expedited_shipping'):
            mitigated_features['transit_distance'] *= 0.7  # Reduce effective distance
        
        if 'increase_inventory' in mitigation_strategy:
            current = mitigated_features.get('inventory_level', 0.5)
            increase = mitigation_strategy['increase_inventory']
            mitigated_features['inventory_level'] = min(1.0, current + increase)
        
        # Get mitigated prediction
        mitigated = self.predict(mitigated_features)
        
        # Calculate improvement
        risk_reduction = baseline['risk_score'] - mitigated['risk_score']
        improvement_pct = (risk_reduction / baseline['risk_score']) * 100 if baseline['risk_score'] > 0 else 0
        
        return {
            'baseline': baseline,
            'mitigated': mitigated,
            'risk_reduction': round(risk_reduction, 3),
            'improvement_percent': round(improvement_pct, 1),
            'worth_implementing': improvement_pct > 20  # Threshold for action
        }


if __name__ == '__main__':
    print("=" * 70)
    print("Disruption Prediction Model Demo")
    print("=" * 70)
    
    # Generate synthetic training data
    np.random.seed(42)
    n_samples = 200
    
    training_data = pd.DataFrame({
        'delay_history': np.random.randint(0, 10, n_samples),
        'supplier_reliability': np.random.uniform(0.5, 1.0, n_samples),
        'transit_distance': np.random.uniform(100, 1000, n_samples),
        'weather_condition': np.random.randint(0, 3, n_samples),
        'order_urgency': np.random.randint(0, 3, n_samples),
        'inventory_level': np.random.uniform(0.1, 1.0, n_samples)
    })
    
    # Generate risk labels based on features
    def assign_risk(row):
        score = (
            row['delay_history'] * 0.1 +
            (1 - row['supplier_reliability']) * 0.3 +
            row['weather_condition'] * 0.2 +
            row['order_urgency'] * 0.1 +
            (1 - row['inventory_level']) * 0.2
        )
        if score > 0.6:
            return 'High'
        elif score > 0.35:
            return 'Medium'
        else:
            return 'Low'
    
    training_data['disruption_risk'] = training_data.apply(assign_risk, axis=1)
    
    # Train model
    print("\n1. Training model...")
    model = DisruptionPredictionModel(n_estimators=50)
    model.train(training_data)
    
    # Test prediction
    print("\n2. Predicting disruption risk...")
    test_shipment = {
        'delay_history': 5,
        'supplier_reliability': 0.65,
        'transit_distance': 750,
        'weather_condition': 2,
        'order_urgency': 2,
        'inventory_level': 0.15
    }
    
    prediction = model.predict(test_shipment)
    print(f"   Risk Level: {prediction['risk_level']}")
    print(f"   Risk Score: {prediction['risk_score']}")
    print(f"   Probabilities: {prediction['probabilities']}")
    
    # Feature importance
    print("\n3. Feature Importance:")
    for feature, importance in prediction['feature_importance'].items():
        print(f"   {feature}: {importance:.3f}")
    
    # Mitigation simulation
    print("\n4. Simulating mitigation strategy...")
    mitigation = {
        'improve_supplier_reliability': 0.2,
        'use_expedited_shipping': True,
        'increase_inventory': 0.1
    }
    
    result = model.simulate_mitigation_impact(test_shipment, mitigation)
    print(f"   Baseline risk: {result['baseline']['risk_level']} ({result['baseline']['risk_score']})")
    print(f"   Mitigated risk: {result['mitigated']['risk_level']} ({result['mitigated']['risk_score']})")
    print(f"   Improvement: {result['improvement_percent']}%")
    print(f"   Recommended: {'YES' if result['worth_implementing'] else 'NO'}")
    
    print("\n" + "=" * 70)
    print("✓ Demo completed successfully!")
    print("=" * 70)