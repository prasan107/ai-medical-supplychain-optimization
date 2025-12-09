import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
import warnings
warnings.filterwarnings("ignore")

try:
    import networkx as nx
    NETWORKX_AVAILABLE = True
except ImportError:
    NETWORKX_AVAILABLE = False
    print("NetworkX not available. Network propagation disabled.")


class RipplePredictionModel:
    """
    Enhanced Ripple Effect Prediction with:
    - Random Forest for impact scoring
    - Network analysis for chain propagation
    - What-if scenario analysis
    - Monte Carlo simulations
    """
    
    def __init__(self, use_network=True):
        """
        Initialize ripple effect prediction model
        
        Args:
            use_network: Enable network-based propagation analysis
        """
        self.linear_model = LinearRegression()
        self.rf_model = RandomForestRegressor(n_estimators=50, max_depth=5, random_state=42)
        self.use_network = use_network and NETWORKX_AVAILABLE
        self.supply_chain_graph = None
        self.is_trained = False
        
        # Propagation decay factors
        self.decay_factors = {
            'supplier_to_manufacturer': 0.9,
            'manufacturer_to_distributor': 0.85,
            'distributor_to_hospital': 0.8
        }
    
    def train(self, historical_data, features=None):
        """
        Train ripple effect prediction models
        
        Args:
            historical_data: DataFrame with delay data
            features: List of feature columns (default: ['delay_duration_days'])
        """
        if features is None:
            features = ['delay_duration_days']
        
        # Ensure required columns exist
        if 'impact_score' not in historical_data.columns:
            print("Error: 'impact_score' column required for training")
            return
        
        # Add derived features for better prediction
        df = historical_data.copy()
        
        # Create additional features if only delay_duration_days exists
        if 'delay_duration_days' in df.columns:
            df['delay_squared'] = df['delay_duration_days'] ** 2
            df['delay_log'] = np.log1p(df['delay_duration_days'])
            df['is_critical'] = (df['delay_duration_days'] > 3).astype(int)
            features_extended = ['delay_duration_days', 'delay_squared', 'delay_log', 'is_critical']
        else:
            features_extended = features
        
        X = df[features_extended]
        y = df['impact_score']
        
        # Train both models
        self.linear_model.fit(df[['delay_duration_days']], y)
        self.rf_model.fit(X, y)
        
        self.trained_features = features_extended
        self.is_trained = True
        print("✓ Ripple effect prediction models trained successfully")
        print(f"  - Linear Regression (baseline)")
        print(f"  - Random Forest (n_estimators=50)")
    
    def predict(self, delay_durations, method='ensemble'):
        """
        Predict impact score for delays
        
        Args:
            delay_durations: int or list of delay days
            method: 'linear', 'random_forest', or 'ensemble'
        
        Returns:
            Impact score(s) between 0 and 1
        """
        if not self.is_trained:
            print("Warning: Model not trained. Using heuristic prediction.")
            if isinstance(delay_durations, int):
                return min(1.0, delay_durations * 0.15)
            return [min(1.0, d * 0.15) for d in delay_durations]
        
        if isinstance(delay_durations, int):
            delay_durations = [delay_durations]
        
        # Prepare features
        df = pd.DataFrame({'delay_duration_days': delay_durations})
        df['delay_squared'] = df['delay_duration_days'] ** 2
        df['delay_log'] = np.log1p(df['delay_duration_days'])
        df['is_critical'] = (df['delay_duration_days'] > 3).astype(int)
        
        # Get predictions
        if method == 'linear':
            predictions = self.linear_model.predict(df[['delay_duration_days']])
        elif method == 'random_forest':
            predictions = self.rf_model.predict(df[self.trained_features])
        else:  # ensemble
            linear_preds = self.linear_model.predict(df[['delay_duration_days']])
            rf_preds = self.rf_model.predict(df[self.trained_features])
            predictions = 0.3 * linear_preds + 0.7 * rf_preds  # Weight RF higher
        
        # Clamp between 0 and 1
        predictions = np.clip(predictions, 0, 1)
        
        return float(predictions[0]) if len(predictions) == 1 else predictions.tolist()
    
    def build_supply_chain_network(self, entities_data):
        """
        Build supply chain network graph for propagation analysis
        
        Args:
            entities_data: Dict with structure:
                {
                    'suppliers': [{'id': 1, 'name': 'S1'}, ...],
                    'manufacturers': [{'id': 1, 'name': 'M1', 'supplier_id': 1}, ...],
                    'distributors': [{'id': 1, 'name': 'D1', 'manufacturer_id': 1}, ...],
                    'hospitals': [{'id': 1, 'name': 'H1', 'distributor_id': 1}, ...]
                }
        """
        if not NETWORKX_AVAILABLE:
            print("NetworkX not available. Network analysis disabled.")
            return
        
        G = nx.DiGraph()
        
        # Add nodes with attributes
        for supplier in entities_data.get('suppliers', []):
            G.add_node(f"supplier_{supplier['id']}", 
                      type='supplier', 
                      name=supplier['name'],
                      layer=0)
        
        for manufacturer in entities_data.get('manufacturers', []):
            G.add_node(f"manufacturer_{manufacturer['id']}", 
                      type='manufacturer', 
                      name=manufacturer['name'],
                      layer=1)
            if 'supplier_id' in manufacturer and manufacturer['supplier_id']:
                G.add_edge(f"supplier_{manufacturer['supplier_id']}", 
                          f"manufacturer_{manufacturer['id']}",
                          relationship='supplies')
        
        for distributor in entities_data.get('distributors', []):
            G.add_node(f"distributor_{distributor['id']}", 
                      type='distributor', 
                      name=distributor['name'],
                      layer=2)
            if 'manufacturer_id' in distributor and distributor['manufacturer_id']:
                G.add_edge(f"manufacturer_{distributor['manufacturer_id']}", 
                          f"distributor_{distributor['id']}",
                          relationship='manufactures')
        
        for hospital in entities_data.get('hospitals', []):
            G.add_node(f"hospital_{hospital['id']}", 
                      type='hospital', 
                      name=hospital['name'],
                      layer=3)
            if 'distributor_id' in hospital and hospital['distributor_id']:
                G.add_edge(f"distributor_{hospital['distributor_id']}", 
                          f"hospital_{hospital['id']}",
                          relationship='distributes')
        
        self.supply_chain_graph = G
        print(f"✓ Supply chain network built: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges")
        return G
    
    def propagate_ripple_effect(self, source_node, initial_impact, max_depth=3):
        """
        Simulate ripple effect propagation through supply chain network
        
        Args:
            source_node: Starting node (e.g., 'supplier_1')
            initial_impact: Initial impact score (0-1)
            max_depth: Maximum propagation depth
        
        Returns:
            Dict of affected nodes with their impact scores
        """
        if not self.supply_chain_graph:
            print("Error: Supply chain network not built. Call build_supply_chain_network() first.")
            return {}
        
        if source_node not in self.supply_chain_graph:
            print(f"Error: Node {source_node} not found in network")
            return {}
        
        affected_nodes = {source_node: initial_impact}
        
        # BFS propagation with decay
        current_layer = [source_node]
        visited = {source_node}
        
        for depth in range(max_depth):
            next_layer = []
            
            for node in current_layer:
                current_impact = affected_nodes[node]
                
                # Get downstream nodes
                for successor in self.supply_chain_graph.successors(node):
                    if successor not in visited:
                        # Apply decay based on relationship type
                        source_type = self.supply_chain_graph.nodes[node]['type']
                        target_type = self.supply_chain_graph.nodes[successor]['type']
                        decay_key = f"{source_type}_to_{target_type}"
                        decay_factor = self.decay_factors.get(decay_key, 0.75)
                        
                        # Calculate propagated impact
                        propagated_impact = current_impact * decay_factor
                        affected_nodes[successor] = propagated_impact
                        
                        next_layer.append(successor)
                        visited.add(successor)
            
            current_layer = next_layer
            if not current_layer:
                break
        
        return affected_nodes
    
    def what_if_analysis(self, scenario, base_delay_days):
        """
        Perform what-if scenario analysis
        
        Args:
            scenario: Dict with scenario parameters
                {
                    'delay_reduction': 0.5,  # 50% reduction
                    'new_supplier': True,    # Add alternative supplier
                    'expedited_shipping': True
                }
            base_delay_days: Original delay in days
        
        Returns:
            Dict with scenario analysis results
        """
        # Calculate base impact
        base_impact = self.predict(base_delay_days)
        
        # Apply scenario modifications
        modified_delay = base_delay_days
        impact_reductions = []
        
        if 'delay_reduction' in scenario:
            reduction = scenario['delay_reduction']
            modified_delay = base_delay_days * (1 - reduction)
            impact_reductions.append(f"Delay reduced by {reduction*100:.0f}%")
        
        if scenario.get('expedited_shipping'):
            modified_delay = max(1, modified_delay - 2)  # 2-day expedited reduction
            impact_reductions.append("Expedited shipping applied")
        
        if scenario.get('new_supplier'):
            modified_delay = max(1, modified_delay * 0.7)  # New supplier reduces delay
            impact_reductions.append("Alternative supplier activated")
        
        # Calculate new impact
        new_impact = self.predict(int(modified_delay))
        impact_improvement = ((base_impact - new_impact) / base_impact) * 100 if base_impact > 0 else 0
        
        return {
            'base_delay_days': base_delay_days,
            'base_impact_score': round(base_impact, 3),
            'modified_delay_days': round(modified_delay, 1),
            'new_impact_score': round(new_impact, 3),
            'impact_improvement_percent': round(impact_improvement, 1),
            'actions_taken': impact_reductions,
            'cost_estimate': self._estimate_scenario_cost(scenario)
        }
    
    def _estimate_scenario_cost(self, scenario):
        """Estimate cost of implementing scenario"""
        cost = 0
        if scenario.get('expedited_shipping'):
            cost += 500
        if scenario.get('new_supplier'):
            cost += 1000
        return f"${cost:,.0f}"
    
    def monte_carlo_simulation(self, delay_range, n_simulations=1000):
        """
        Run Monte Carlo simulation for risk assessment
        
        Args:
            delay_range: Tuple (min_delay, max_delay) in days
            n_simulations: Number of simulations to run
        
        Returns:
            Dict with simulation statistics
        """
        min_delay, max_delay = delay_range
        
        # Generate random delays
        delays = np.random.uniform(min_delay, max_delay, n_simulations)
        
        # Predict impacts
        impacts = [self.predict(int(d)) for d in delays]
        
        # Calculate statistics
        return {
            'mean_impact': round(np.mean(impacts), 3),
            'median_impact': round(np.median(impacts), 3),
            'std_impact': round(np.std(impacts), 3),
            'risk_high_impact': round(sum(i > 0.7 for i in impacts) / n_simulations, 3),
            'risk_medium_impact': round(sum(0.3 < i <= 0.7 for i in impacts) / n_simulations, 3),
            'risk_low_impact': round(sum(i <= 0.3 for i in impacts) / n_simulations, 3),
            'percentile_95': round(np.percentile(impacts, 95), 3)
        }


if __name__ == '__main__':
    print("=" * 70)
    print("Enhanced Ripple Effect Prediction Model Demo")
    print("=" * 70)
    
    # 1. Train model
    print("\n1. Training models...")
    data = pd.DataFrame({
        'delay_duration_days': [1, 2, 3, 4, 5, 6, 7, 8],
        'impact_score': [0.15, 0.25, 0.40, 0.55, 0.70, 0.82, 0.91, 0.96]
    })
    
    model = RipplePredictionModel()
    model.train(data)
    
    # 2. Predict impact
    print("\n2. Predicting impact for 5-day delay...")
    impact = model.predict(5, method='ensemble')
    print(f"   Predicted impact: {impact:.3f}")
    
    # 3. Build network
    print("\n3. Building supply chain network...")
    entities = {
        'suppliers': [{'id': 1, 'name': 'Supplier A'}, {'id': 2, 'name': 'Supplier B'}],
        'manufacturers': [{'id': 1, 'name': 'Manufacturer X', 'supplier_id': 1}],
        'distributors': [{'id': 1, 'name': 'Distributor Y', 'manufacturer_id': 1}],
        'hospitals': [{'id': 1, 'name': 'Hospital Z', 'distributor_id': 1}]
    }
    model.build_supply_chain_network(entities)
    
    # 4. Propagate ripple
    print("\n4. Simulating ripple effect propagation...")
    affected = model.propagate_ripple_effect('supplier_1', 0.8, max_depth=3)
    print("   Affected nodes:")
    for node, impact_val in affected.items():
        print(f"   - {node}: {impact_val:.3f}")
    
    # 5. What-if analysis
    print("\n5. Running what-if scenario...")
    scenario = {
        'delay_reduction': 0.5,
        'expedited_shipping': True,
        'new_supplier': True
    }
    analysis = model.what_if_analysis(scenario, base_delay_days=7)
    print(f"   Base impact: {analysis['base_impact_score']}")
    print(f"   New impact: {analysis['new_impact_score']}")
    print(f"   Improvement: {analysis['impact_improvement_percent']}%")
    print(f"   Cost: {analysis['cost_estimate']}")
    
    # 6. Monte Carlo simulation
    print("\n6. Running Monte Carlo simulation (1000 iterations)...")
    mc_results = model.monte_carlo_simulation((1, 10), n_simulations=1000)
    print(f"   Mean impact: {mc_results['mean_impact']}")
    print(f"   High risk probability: {mc_results['risk_high_impact']:.1%}")
    print(f"   95th percentile: {mc_results['percentile_95']}")
    
    print("\n" + "=" * 70)
    print("✓ Demo completed successfully!")
    print("=" * 70)