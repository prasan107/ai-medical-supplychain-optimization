"""
OPTIMIZED Orchestration Logic
- Uses existing 30-day seed data (NO deletion)
- Supports 7/14/30 day filters
- Enhanced optimization with route strategies
"""

import random
from datetime import timedelta
import pandas as pd
import warnings
warnings.filterwarnings("ignore", message="X does not have valid feature names")

from django.db.models import F, Q
from django.contrib.contenttypes.models import ContentType
from django.utils import timezone
from supplychain.models import Notification
from django.contrib.contenttypes.models import ContentType

from supplychain.models import (
    Shipment, Inventory, RippleAlert, Hospital, Product,
    Manufacturer, Distributor, Supplier, DemandForecast
)
from ai_service.demand_model import DemandForecastingModel
from ai_service.ripple_model import RipplePredictionModel
from ai_service.optimizer import SupplyChainOptimizer

# Initialize AI models (FAST mode)
demand_model = DemandForecastingModel(model_type='linear')
ripple_model = RipplePredictionModel(use_network=True)
optimizer = SupplyChainOptimizer()

# Training data
MOCK_HISTORICAL_DEMAND = {
    'date': pd.to_datetime(['2025-01-01', '2025-01-02', '2025-01-03', '2025-01-04', '2025-01-05',
                           '2025-01-06', '2025-01-07', '2025-01-08', '2025-01-09', '2025-01-10']),
    'quantity': [100, 110, 120, 115, 130, 135, 125, 140, 145, 150]
}

MOCK_HISTORICAL_RIPPLE = {
    'delay_duration_days': [1, 2, 3, 4, 5, 6, 7, 8],
    'impact_score': [0.15, 0.25, 0.40, 0.55, 0.70, 0.82, 0.91, 0.96]
}

def train_ai_models():
    """Train all AI models (OPTIMIZED - <1 second)"""
    print("Starting AI model training...")
    demand_model.train(pd.DataFrame(MOCK_HISTORICAL_DEMAND))
    ripple_model.train(pd.DataFrame(MOCK_HISTORICAL_RIPPLE))
    build_supply_chain_network()
    print("All AI models trained successfully with enhanced features.")

def build_supply_chain_network():
    """Build network graph for ripple effect propagation"""
    try:
        suppliers = Supplier.objects.all()
        manufacturers = Manufacturer.objects.all()
        distributors = Distributor.objects.all()
        hospitals = Hospital.objects.all()
        
        entities_data = {
            'suppliers': [{'id': s.id, 'name': s.name} for s in suppliers],
            'manufacturers': [
                {'id': m.id, 'name': m.name, 'supplier_id': m.supplier_id if m.supplier else None}
                for m in manufacturers
            ],
            'distributors': [
                {'id': d.id, 'name': d.name, 'manufacturer_id': d.manufacturer_id if d.manufacturer else None}
                for d in distributors
            ],
            'hospitals': [
                {'id': h.id, 'name': h.name, 'distributor_id': h.distributor_id if h.distributor else None}
                for h in hospitals
            ]
        }
        
        ripple_model.build_supply_chain_network(entities_data)
        print("Supply chain network built successfully")
    except Exception as e:
        print(f"Warning: Could not build supply chain network: {e}")

def update_shipment_status():
    """Update shipment statuses"""
    today = timezone.now().date()
    
    overdue_in_transit = Shipment.objects.filter(status='in_transit', expected_delivery_date__lt=today)
    overdue_in_transit.update(status='delayed')
    
    current_in_transit = Shipment.objects.filter(status='in_transit', expected_delivery_date__gte=today)
    
    for shipment in current_in_transit:
        if random.random() < 0.05:
            shipment.status = 'delivered'
            shipment.actual_delivery_date = today
            shipment.save()
            update_inventory_on_delivery(shipment)
        elif random.random() < 0.02:
            shipment.status = 'delayed'
            shipment.save()
    
    in_transit_candidates = Shipment.objects.filter(status='on_time', expected_delivery_date__gt=today).exclude(id__in=current_in_transit)
    
    for shipment in in_transit_candidates[:min(10, len(in_transit_candidates))]:
        if random.random() < 0.5:
            shipment.status = 'in_transit'
            shipment.save()
    
    on_time_ready = Shipment.objects.filter(status='on_time', expected_delivery_date__lte=today)
    on_time_ready.update(status='delivered', actual_delivery_date=today)
    
    for shipment in on_time_ready:
        update_inventory_on_delivery(shipment)

def update_inventory_on_delivery(shipment):
    """Update inventory when shipment is delivered"""
    try:
        inventory = Inventory.objects.get(
            entity_content_type=shipment.to_content_type,
            entity_object_id=shipment.to_object_id,
            product=shipment.product
        )
        inventory.quantity = F('quantity') + shipment.quantity
        inventory.save()
    except Inventory.DoesNotExist:
        Inventory.objects.create(
            entity_content_type=shipment.to_content_type,
            entity_object_id=shipment.to_object_id,
            product=shipment.product,
            quantity=shipment.quantity
        )

def calculate_ripple_alerts():
    """Calculate ripple alerts with priority levels AND create notifications"""
    affected_shipments = Shipment.objects.filter(Q(status='delayed') | Q(status='in_transit'))
    
    RippleAlert.objects.all().delete()
    alerts = []
    
    for shipment in affected_shipments:
        delay_days = (timezone.now().date() - shipment.expected_delivery_date).days
        
        if delay_days > 1:
            predicted_impact = ripple_model.predict(delay_days, method='ensemble')
            priority = get_priority_level(predicted_impact)
            affected_entity = shipment.to_entity
            
            if predicted_impact > 0.3:
                alert_message = format_alert_message(shipment, affected_entity, predicted_impact, priority)
                alert = RippleAlert.objects.create(
                    shipment=shipment, 
                    affected_entity=affected_entity, 
                    alert_message=alert_message,
                    priority=get_numeric_priority(priority),  # NEW
                    impact_score=predicted_impact  # NEW
                )
                alerts.append(alert)
                
                # ✨ CREATE NOTIFICATION WHEN ALERT IS GENERATED
                create_notification_from_alert(alert, shipment, affected_entity, predicted_impact, priority)
    
    alerts.sort(key=lambda a: extract_priority_score(a.alert_message), reverse=True)
    return alerts


# NEW HELPER FUNCTION
def get_numeric_priority(priority_str):
    """Convert RED/YELLOW/GREEN to 3/2/1"""
    priority_map = {'RED': 3, 'YELLOW': 2, 'GREEN': 1}
    return priority_map.get(priority_str, 1)


# ✨ NEW FUNCTION: Create notifications from alerts
def create_notification_from_alert(alert, shipment, affected_entity, impact_score, priority):
    """Create a notification when an alert is generated"""
    
    # Determine notification type based on priority
    if priority == 'RED':
        notification_type = 'critical'
        category = 'stockout'
    elif priority == 'YELLOW':
        notification_type = 'warning'
        category = 'shipment_delay'
    else:
        notification_type = 'info'
        category = 'shipment_delay'
    
    # Get hospital if affected entity is a hospital
    hospital = None
    if affected_entity and isinstance(affected_entity, Hospital):
        hospital = affected_entity
    
    # Create notification title
    if priority == 'RED':
        title = f"🔴 CRITICAL: {shipment.product.name} Supply Disruption"
    elif priority == 'YELLOW':
        title = f"⚠️ WARNING: {shipment.product.name} Delay Detected"
    else:
        title = f"ℹ️ INFO: {shipment.product.name} In Transit"
    
    # Create notification message
    message = f"{shipment.product.name} shipment (#{shipment.id}) is {shipment.status}. "
    message += f"Impact score: {impact_score:.0%}. "
    if affected_entity:
        message += f"Affected: {affected_entity.name}. "
    if delay_days := (timezone.now().date() - shipment.expected_delivery_date).days:
        if delay_days > 0:
            message += f"Delayed by {delay_days} day{'s' if delay_days > 1 else ''}."
    
    # Create the notification
    try:
        Notification.objects.create(
            notification_type=notification_type,
            category=category,
            title=title,
            message=message,
            impact_score=impact_score,
            hospital=hospital,
            affected_content_type=ContentType.objects.get_for_model(shipment),
            affected_object_id=shipment.id,
            expires_at=timezone.now() + timedelta(days=7)  # Auto-expire after 7 days
        )
        print(f"✅ Notification created: {title}")
    except Exception as e:
        print(f"❌ Failed to create notification: {e}")
        
def get_priority_level(impact_score):
    """Determine priority level"""
    if impact_score > 0.7:
        return 'RED'
    elif impact_score > 0.3:
        return 'YELLOW'
    else:
        return 'GREEN'

def format_alert_message(shipment, affected_entity, predicted_impact, priority):
    """Format alert message with priority"""
    from_entity = shipment.from_entity
    from_type = shipment.from_content_type.model.title()
    affected_name = affected_entity.name if affected_entity else "Unknown"
    
    return (
        f"[{priority}] ALERT ({predicted_impact:.2f}): "
        f"{shipment.product.name} {'delayed' if shipment.status == 'delayed' else 'in transit with delay'} "
        f"from {from_type}: {from_entity} to {affected_name}."
    )

def extract_priority_score(alert_message):
    """Extract priority score for sorting"""
    if '[RED]' in alert_message:
        return 3
    elif '[YELLOW]' in alert_message:
        return 2
    else:
        return 1

# ========================================
# FIXED: Use existing seed data (30 days)
# ========================================
def check_demand_forecasts(days=7):
    """
    FIXED: Use existing forecasts from seed data
    No longer deletes/regenerates - uses what's already in DB
    Supports 7/14/30 day filters
    """
    from datetime import timedelta
    from django.utils import timezone
    
    today = timezone.now().date()
    end_date = today + timedelta(days=days)
    
    # Get existing forecasts from seed data
    existing_forecasts = DemandForecast.objects.filter(
        forecast_date__gt=today,
        forecast_date__lte=end_date
    ).select_related('hospital', 'product').order_by('forecast_date')
    
    hospitals = Hospital.objects.all()
    
    # Check if we have data
    if existing_forecasts.count() == 0:
        print(f"⚠️ No forecasts found! Run: python manage.py seed_data")
        return generate_fallback_forecasts(days)
    
    print(f"✅ Using {existing_forecasts.count()} existing forecasts ({days} days)")
    
    # Group by hospital
    grouped_data = {}
    
    for forecast in existing_forecasts:
        hospital_id = forecast.hospital.id
        hospital_name = forecast.hospital.name
        date_str = forecast.forecast_date.strftime('%Y-%m-%d')
        
        if hospital_id not in grouped_data:
            grouped_data[hospital_id] = {
                'hospital_name': hospital_name,
                'dates': {}
            }
        
        if date_str not in grouped_data[hospital_id]['dates']:
            grouped_data[hospital_id]['dates'][date_str] = []
        
        grouped_data[hospital_id]['dates'][date_str].append({
            'product_id': forecast.product.id,
            'product_name': forecast.product.name,
            'quantity': forecast.quantity_forecasted,
            'confidence': forecast.confidence
        })
    
    # Format response
    total_demand = sum(f.quantity_forecasted for f in existing_forecasts)
    avg_confidence = sum(f.confidence for f in existing_forecasts) / existing_forecasts.count() if existing_forecasts.count() > 0 else 0.7
    
    formatted_response = {
        'forecasts_by_hospital': [],
        'summary': {
            'total_forecasts': existing_forecasts.count(),
            'total_demand': total_demand,
            'avg_confidence': round(avg_confidence, 2),
            'hospitals_count': hospitals.count(),
            'products_count': Product.objects.count(),
            'days_forecasted': days
        }
    }
    
    # Structure per hospital
    for hospital_id, hospital_data in grouped_data.items():
        hospital_forecast = {
            'hospital_id': hospital_id,
            'hospital_name': hospital_data['hospital_name'],
            'forecast_data': []
        }
        
        for date_str, products_data in sorted(hospital_data['dates'].items()):
            hospital_forecast['forecast_data'].append({
                'date': date_str,
                'products': products_data
            })
        
        formatted_response['forecasts_by_hospital'].append(hospital_forecast)
    
    print(f"📊 Response: {len(formatted_response['forecasts_by_hospital'])} hospitals × {days} days")
    return formatted_response

def generate_fallback_forecasts(days=7):
    """Fallback if no seed data exists"""
    import random
    from datetime import timedelta
    
    today = timezone.now().date()
    hospitals = Hospital.objects.all()
    products = Product.objects.all()
    
    if not hospitals.exists() or not products.exists():
        return {'forecasts_by_hospital': [], 'summary': {'total_forecasts': 0, 'total_demand': 0}}
    
    grouped_data = {}
    for hospital in hospitals:
        grouped_data[hospital.id] = {'hospital_name': hospital.name, 'dates': {}}
        for day in range(days):
            date = today + timedelta(days=day + 1)
            date_str = date.strftime('%Y-%m-%d')
            grouped_data[hospital.id]['dates'][date_str] = []
            for product in products[:5]:
                grouped_data[hospital.id]['dates'][date_str].append({
                    'product_id': product.id,
                    'product_name': product.name,
                    'quantity': random.randint(50, 300),
                    'confidence': 0.7
                })
    
    formatted_response = {
        'forecasts_by_hospital': [],
        'summary': {'total_forecasts': days * len(hospitals) * 5, 'total_demand': 0, 'avg_confidence': 0.7}
    }
    
    for hospital_id, hospital_data in grouped_data.items():
        hospital_forecast = {'hospital_id': hospital_id, 'hospital_name': hospital_data['hospital_name'], 'forecast_data': []}
        for date_str, products_data in sorted(hospital_data['dates'].items()):
            hospital_forecast['forecast_data'].append({'date': date_str, 'products': products_data})
        formatted_response['forecasts_by_hospital'].append(hospital_forecast)
    
    return formatted_response

def run_optimization_analysis():
    """Run optimization analysis with route strategies"""
    hospital = Hospital.objects.first()
    product = Product.objects.first()
    
    if not hospital or not product:
        return {"message": "No data available for optimization"}
    
    try:
        mc_results = ripple_model.monte_carlo_simulation((1, 10), n_simulations=1000)
    except:
        mc_results = {'risk_high_impact': 0.2, 'risk_medium_impact': 0.5, 'mean_impact': 0.4, 'percentile_95': 0.8}
    
    return {
        "supplier_analysis": optimizer.recommend_alternative_supplier(product, hospital),
        "cost_optimized_route": optimizer.optimize_supply_route(product, hospital, 'cost_optimization'),
        "time_optimized_route": optimizer.optimize_supply_route(product, hospital, 'time_optimization'),
        "reliability_optimized_route": optimizer.optimize_supply_route(product, hospital, 'reliability_optimization'),
        "hybrid_optimized_route": optimizer.optimize_supply_route(product, hospital, 'hybrid_optimization'),
        "risk_assessment": {
            "high_risk_probability": f"{mc_results['risk_high_impact']:.1%}",
            "medium_risk_probability": f"{mc_results['risk_medium_impact']:.1%}",
            "mean_impact": mc_results['mean_impact'],
            "95th_percentile": mc_results['percentile_95']
        },
        "recommendations": [
            {"description": "Diversify supplier base to reduce single-point-of-failure risk", "priority": "high"},
            {"description": "Implement real-time inventory monitoring", "priority": "medium"},
            {"description": "Establish emergency backup routes", "priority": "high"}
        ]
    }

def run_orchestration_dashboard(days=7):
    """Main orchestration with days parameter"""
    print(f"🔄 Running orchestration (forecast: {days} days)...")
    
    update_shipment_status()
    ripple_alerts = calculate_ripple_alerts()
    demand_forecast_data = check_demand_forecasts(days=days)
    optimization_analysis = run_optimization_analysis()
    
    # Enhanced shipments
    enhanced_shipments = []
    for shipment in Shipment.objects.select_related('product', 'from_content_type', 'to_content_type').all():
        from_entity_name = shipment.from_entity.name if shipment.from_entity else f"{shipment.from_content_type.model} {shipment.from_object_id}"
        to_entity_name = shipment.to_entity.name if shipment.to_entity else f"{shipment.to_content_type.model} {shipment.to_object_id}"
        
        priority = 'NORMAL'
        if shipment.status in ['delayed', 'in_transit']:
            delay_days = (timezone.now().date() - shipment.expected_delivery_date).days
            if delay_days > 0:
                impact = ripple_model.predict(delay_days)
                priority = get_priority_level(impact)
        
        enhanced_shipments.append({
            "id": shipment.id,
            "status": shipment.status,
            "priority": priority,
            "expected_delivery_date": str(shipment.expected_delivery_date),
            "actual_delivery_date": str(shipment.actual_delivery_date) if shipment.actual_delivery_date else None,
            "from_entity_type": shipment.from_content_type.model,
            "from_entity_id": shipment.from_object_id,
            "from_entity_name": from_entity_name,
            "to_entity_type": shipment.to_content_type.model,
            "to_entity_id": shipment.to_object_id,
            "to_entity_name": to_entity_name,
            "product_name": shipment.product.name,
            "quantity": shipment.quantity
        })
    
    print("✅ Orchestration complete")
    
    return {
        "shipments": enhanced_shipments,
        "ripple_alerts": [
            {
                "id": alert.id,
                "alert_message": alert.alert_message,
                "priority": extract_priority_score(alert.alert_message),
                "impact_score": float(alert.alert_message.split('(')[1].split(')')[0]) if '(' in alert.alert_message else 0.5,
                "shipment_id": alert.shipment_id,
                "affected_entity_type": alert.affected_content_type.model,
                "affected_entity_id": alert.affected_object_id,
                "affected_entity_name": str(alert.affected_entity),
                "timestamp": alert.timestamp.isoformat()
            }
            for alert in ripple_alerts
        ],
        "demand_forecast": demand_forecast_data,
        "optimization_analysis": optimization_analysis,
        "system_health": {
            "total_shipments": Shipment.objects.count(),
            "delayed_shipments": Shipment.objects.filter(status='delayed').count(),
            "in_transit_shipments": Shipment.objects.filter(status='in_transit').count(),
            "delivered_shipments": Shipment.objects.filter(status='delivered').count(),
            "active_alerts": len(ripple_alerts),
            "high_priority_alerts": sum(1 for a in ripple_alerts if '[RED]' in a.alert_message)
        }
    }