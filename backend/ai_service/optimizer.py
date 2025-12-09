import random
import logging
from django.db.models import Q, Avg, Count
from django.contrib.contenttypes.models import ContentType
from django.utils import timezone
from datetime import timedelta
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA

class SupplyChainOptimizer:
    def __init__(self):
        self.optimization_strategies = ['cost_optimization', 'time_optimization', 'reliability_optimization', 'hybrid_optimization']

    def forecast_demand(self, product, hospital, days=7):
        """Basic ARIMA demand forecast"""
        from supplychain.models import DemandForecast
        historical_data = DemandForecast.objects.filter(
            product=product, hospital=hospital
        ).values_list('quantity_forecasted', flat=True).order_by('forecast_date')[:30]
        
        if len(historical_data) < 2:
            return [random.randint(10, 300) for _ in range(days)]
        
        series = pd.Series(historical_data)
        model = ARIMA(series, order=(1, 1, 1))  # Simple ARIMA (p,d,q)
        model_fit = model.fit()
        forecast = model_fit.forecast(steps=days)
        return [max(10, int(val)) for val in forecast]

    # ... (keep existing methods, enhance _calculate_distance with Geo library if available) ...
    
    def recommend_alternative_supplier(self, product, hospital):
        """Enhanced alternative supplier recommendations"""
        from supplychain.models import Supplier, Manufacturer, Distributor, Inventory, Shipment
        
        try:
            # Get current distributor and find alternatives
            current_distributor = hospital.distributor
            alternative_distributors = Distributor.objects.exclude(
                id=current_distributor.id if current_distributor else None
            )
            
            if not alternative_distributors.exists():
                return "Contact procurement team - no alternative distributors in network"
            
            # Analyze and score each alternative
            scored_alternatives = []
            for distributor in alternative_distributors:
                analysis = self._analyze_entity_performance(distributor, product, 'distributor')
                if analysis['score'] > 0:
                    scored_alternatives.append({
                        'entity': distributor,
                        'type': 'distributor',
                        'analysis': analysis
                    })
            
            if scored_alternatives:
                best_alternative = max(scored_alternatives, key=lambda x: x['analysis']['score'])
                return self._format_detailed_recommendation(best_alternative, product)
            else:
                return "Alternative distributors analyzed - emergency procurement required"
                
        except Exception as e:
            logging.error(f"Supplier recommendation failed: {e}")
            return "Emergency supplier contact required - system analysis unavailable"
    
    def recommend_alternative_manufacturer(self, product):
        """Get alternative manufacturer recommendations"""
        from supplychain.models import Manufacturer
        
        try:
            manufacturers = Manufacturer.objects.filter(products=product)
            if manufacturers.exists():
                alternatives = []
                for manufacturer in manufacturers:
                    analysis = self._analyze_entity_performance(manufacturer, product, 'manufacturer')
                    alternatives.append({
                        'entity': manufacturer,
                        'type': 'manufacturer',
                        'analysis': analysis
                    })
                
                if alternatives:
                    best_manufacturer = max(alternatives, key=lambda x: x['analysis']['score'])
                    return self._format_detailed_recommendation(best_manufacturer, product)
                    
            return "Contact manufacturing partners for alternative production"
            
        except Exception as e:
            return "Activate backup manufacturing network"
    
    def recommend_alternative_supplier_entity(self, product):
        """Get alternative supplier entity recommendations"""
        from supplychain.models import Supplier
        
        try:
            suppliers = Supplier.objects.all()
            if suppliers.exists():
                alternatives = []
                for supplier in suppliers:
                    analysis = self._analyze_entity_performance(supplier, product, 'supplier')
                    alternatives.append({
                        'entity': supplier,
                        'type': 'supplier', 
                        'analysis': analysis
                    })
                
                if alternatives:
                    best_supplier = max(alternatives, key=lambda x: x['analysis']['score'])
                    return self._format_detailed_recommendation(best_supplier, product)
                    
            return "Contact sourcing team for alternative suppliers"
            
        except Exception as e:
            return "Activate emergency supplier network"
    
    def _analyze_entity_performance(self, entity, product, entity_type):
        """Enhanced entity performance analysis"""
        from supplychain.models import Shipment, Inventory
        
        # Get content type for the entity
        entity_ct = ContentType.objects.get_for_model(entity)
        
        # Analyze outgoing shipments (entity as source)
        outgoing_shipments = Shipment.objects.filter(
            from_content_type=entity_ct,
            from_object_id=entity.id,
            product=product
        )
        
        if not outgoing_shipments.exists():
            # Return default scores for entities with no history
            return {
                'score': 0.6,  # Neutral score
                'reliability': 'Unknown',
                'avg_delay': 'No data',
                'inventory_level': self._check_inventory_level(entity, product),
                'performance_metrics': 'Insufficient data'
            }
        
        # Calculate performance metrics
        total_shipments = outgoing_shipments.count()
        delivered_count = outgoing_shipments.filter(status='delivered').count()
        delayed_count = outgoing_shipments.filter(status='delayed').count()
        
        # Calculate reliability rate
        reliability_rate = (delivered_count / total_shipments) * 100 if total_shipments > 0 else 50
        
        # Calculate average delay
        total_delay_days = 0
        delayed_shipments = outgoing_shipments.filter(status='delayed')
        
        for shipment in delayed_shipments:
            if shipment.expected_delivery_date:
                delay_days = (timezone.now().date() - shipment.expected_delivery_date).days
                total_delay_days += delay_days
        
        avg_delay = total_delay_days / delayed_count if delayed_count > 0 else 0
        
        # Calculate overall performance score
        reliability_score = reliability_rate / 100
        delay_penalty = max(0, 1 - (avg_delay / 10))  # Penalize delays
        volume_bonus = min(1, total_shipments / 5)  # Bonus for experience
        
        overall_score = (reliability_score * 0.5) + (delay_penalty * 0.3) + (volume_bonus * 0.2)
        
        return {
            'score': min(1.0, overall_score),
            'reliability': f"{reliability_rate:.1f}%",
            'avg_delay': f"{avg_delay:.1f} days" if avg_delay > 0 else "On time",
            'inventory_level': self._check_inventory_level(entity, product),
            'performance_metrics': f"{total_shipments} shipments analyzed"
        }
    
    def _check_inventory_level(self, entity, product):
        """Check inventory level at entity for specific product"""
        from supplychain.models import Inventory
        
        try:
            entity_ct = ContentType.objects.get_for_model(entity)
            inventory = Inventory.objects.get(
                entity_content_type=entity_ct,
                entity_object_id=entity.id,
                product=product
            )
            
            if inventory.quantity > 100:
                return "High Stock"
            elif inventory.quantity > 50:
                return "Medium Stock" 
            elif inventory.quantity > 10:
                return "Low Stock"
            else:
                return "Critical Low"
                
        except Inventory.DoesNotExist:
            return "Stock Unknown"
    
    def _format_detailed_recommendation(self, recommendation, product):
        """Format detailed recommendation with performance metrics"""
        entity = recommendation['entity']
        analysis = recommendation['analysis']
        entity_type = recommendation['type'].title()
        
        return (
            f"Switch to {entity.name} "
            f"(Reliability: {analysis['reliability']}, "
            f"Avg Delay: {analysis['avg_delay']}, "
            f"Inventory: {analysis['inventory_level']}, "
            f"Performance Score: {analysis['score']:.2f})"
        )
    
    def optimize_supply_route(self, product, destination_hospital, strategy='hybrid'):
        """Enhanced supply route optimization"""
        from supplychain.models import Supplier, Manufacturer, Distributor
        
        try:
            # Get available entities
            suppliers = Supplier.objects.all()[:3]
            manufacturers = Manufacturer.objects.filter(products=product)[:3] 
            distributors = Distributor.objects.all()[:3]
            
            if not manufacturers.exists():
                return "No manufacturers available for route optimization"
            
            # Generate and score routes
            routes = []
            for supplier in suppliers:
                for manufacturer in manufacturers:
                    for distributor in distributors:
                        route_data = {
                            'supplier': supplier,
                            'manufacturer': manufacturer,
                            'distributor': distributor,
                            'hospital': destination_hospital,
                            'strategy': strategy
                        }
                        
                        score = self._calculate_enhanced_route_score(route_data, product)
                        
                        routes.append({
                            **route_data,
                            'score': score,
                            'route_id': f"{supplier.id}-{manufacturer.id}-{distributor.id}"
                        })
            
            # Sort by score and return best route
            routes.sort(key=lambda x: x['score'], reverse=True)
            
            if routes:
                best_route = routes[0]
                return self._format_route_recommendation(best_route, strategy)
            else:
                return "No viable routes found - manual coordination required"
                
        except Exception as e:
            logging.error(f"Route optimization failed: {e}")
            return f"Route optimization unavailable - {strategy} analysis failed"
    
    def _calculate_enhanced_route_score(self, route_data, product):
        """Enhanced route scoring with realistic factors"""
        supplier = route_data['supplier']
        manufacturer = route_data['manufacturer']
        distributor = route_data['distributor']
        hospital = route_data['hospital']
        strategy = route_data['strategy']
        
        # Simulate realistic distances and costs
        distance_s_to_m = self._calculate_distance(supplier.location, manufacturer.location)
        distance_m_to_d = self._calculate_distance(manufacturer.location, distributor.location)
        distance_d_to_h = self._calculate_distance(distributor.location, hospital.location)
        
        total_distance = distance_s_to_m + distance_m_to_d + distance_d_to_h
        
        # Calculate metrics
        estimated_cost = total_distance * 12 + random.uniform(100, 500)  # Base transport cost
        estimated_time = total_distance / 45 + random.uniform(0.5, 2.0)  # Hours
        
        # Get reliability scores for each entity
        supplier_reliability = self._analyze_entity_performance(supplier, product, 'supplier')['score']
        manufacturer_reliability = self._analyze_entity_performance(manufacturer, product, 'manufacturer')['score']  
        distributor_reliability = self._analyze_entity_performance(distributor, product, 'distributor')['score']
        
        overall_reliability = (supplier_reliability + manufacturer_reliability + distributor_reliability) / 3
        
        # Strategy-based scoring
        if strategy == 'cost_optimization':
            return max(0, 1 - (estimated_cost / 5000))
        elif strategy == 'time_optimization':
            return max(0, 1 - (estimated_time / 100))
        elif strategy == 'reliability_optimization':
            return overall_reliability
        else:  # hybrid_optimization
            cost_score = max(0, 1 - (estimated_cost / 5000))
            time_score = max(0, 1 - (estimated_time / 100))
            return (cost_score * 0.25) + (time_score * 0.25) + (overall_reliability * 0.5)
    
    def _calculate_distance(self, location1, location2):
        """Simulate distance calculation between locations"""
        # Simple simulation - in reality would use geographic coordinates
        return random.uniform(50, 400)  # kilometers
    
    def _format_route_recommendation(self, route, strategy):
        """Format route recommendation with strategy context"""
        strategy_name = strategy.replace('_', ' ').title()
        
        return (
            f"OPTIMAL ROUTE ({strategy_name}): "
            f"{route['supplier'].name} → "
            f"{route['manufacturer'].name} → " 
            f"{route['distributor'].name} "
            f"(Score: {route['score']:.2f})"
        )
    
    def generate_contingency_plan(self, disrupted_shipment):
        """Enhanced contingency plan generation"""
        product = disrupted_shipment.product
        destination = disrupted_shipment.to_entity
        
        plans = []
        
        # Plan A: Alternative supplier/distributor
        if hasattr(destination, 'name'):  # If it's a hospital
            alt_recommendation = self.recommend_alternative_supplier(product, destination)
            plans.append(f"Plan A: {alt_recommendation}")
        else:
            plans.append("Plan A: Contact alternative suppliers in network")
        
        # Plan B: Expedited delivery
        plans.append("Plan B: Activate expedited shipping with current supplier")
        
        # Plan C: Emergency redistribution
        plans.append("Plan C: Emergency redistribution from regional stock")
        
        # Plan D: Alternative manufacturing
        alt_manufacturer = self.recommend_alternative_manufacturer(product)
        plans.append(f"Plan D: {alt_manufacturer}")
        
        return " | ".join(plans)