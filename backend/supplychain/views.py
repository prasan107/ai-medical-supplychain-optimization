# backend/supplychain/views.py - FIXED VERSION (No Auto-Notifications)

from rest_framework import viewsets, filters
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from datetime import timedelta
from django.core.cache import cache
from django.contrib.contenttypes.models import ContentType

from .models import (
    Supplier, Manufacturer, Distributor, Hospital, Product, Shipment, 
    DelayEvent, DemandForecast, Category, Inventory, Patient, RippleAlert,
    Notification, OptimizationRecord
)
from .serializers import (
    SupplierSerializer, ManufacturerSerializer, DistributorSerializer,
    HospitalSerializer, ProductSerializer, ShipmentSerializer,
    DelayEventSerializer, DemandForecastSerializer, CategorySerializer, 
    InventorySerializer, PatientSerializer, RippleAlertSerializer,
    NotificationSerializer, OptimizationRecordSerializer
)

# ===== EXISTING VIEWSETS (Keep as-is) =====

class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'location']


class ManufacturerViewSet(viewsets.ModelViewSet):
    queryset = Manufacturer.objects.all()
    serializer_class = ManufacturerSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'location']


class DistributorViewSet(viewsets.ModelViewSet):
    queryset = Distributor.objects.all()
    serializer_class = DistributorSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'location']


class HospitalViewSet(viewsets.ModelViewSet):
    queryset = Hospital.objects.all()
    serializer_class = HospitalSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'location']


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'condition']


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'category__id': ['exact'],
        'cost': ['lte', 'gte'],
        'lifespan_days': ['lte', 'gte']
    }
    search_fields = ['name', 'description']
    ordering_fields = ['cost', 'created_at']
    ordering = ['created_at']


class ShipmentViewSet(viewsets.ModelViewSet):
    queryset = Shipment.objects.all()
    serializer_class = ShipmentSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'product__id']
    ordering_fields = ['expected_delivery_date', 'actual_delivery_date']


class DelayEventViewSet(viewsets.ModelViewSet):
    queryset = DelayEvent.objects.all()
    serializer_class = DelayEventSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['delay_type', 'shipment__id']


class DemandForecastViewSet(viewsets.ModelViewSet):
    queryset = DemandForecast.objects.all()
    serializer_class = DemandForecastSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['product__id', 'hospital__id', 'forecast_date']


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']


class InventoryViewSet(viewsets.ModelViewSet):
    queryset = Inventory.objects.all()
    serializer_class = InventorySerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['product__id']


class RippleAlertViewSet(viewsets.ModelViewSet):
    queryset = RippleAlert.objects.all()
    serializer_class = RippleAlertSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['shipment__id']
    ordering_fields = ['timestamp']
    ordering = ['-timestamp']


# ===== MAIN DASHBOARD ENDPOINT (FIXED - NO AUTO-NOTIFICATIONS) =====

@api_view(['GET'])
def orchestration_dashboard(request):
    """Enhanced dashboard WITHOUT auto-creating notifications"""
    
    # Try cache first (30 seconds TTL)
    cache_key = 'dashboard_data_v2'
    cached_data = cache.get(cache_key)
    
    if cached_data:
        print("✅ Returning cached dashboard data")
        return Response(cached_data)
    
    print("🔄 Generating fresh dashboard data...")
    
    # ===== DEMAND FORECASTS (grouped by hospital) =====
    forecasts_by_hospital = []
    hospitals = Hospital.objects.all()
    
    for hospital in hospitals:
        hospital_forecasts = DemandForecast.objects.filter(
            hospital=hospital
        ).select_related('product').order_by('forecast_date')[:30]
        
        # Group by date
        forecast_data = {}
        for forecast in hospital_forecasts:
            date_key = forecast.forecast_date.strftime('%Y-%m-%d')
            if date_key not in forecast_data:
                forecast_data[date_key] = {
                    'date': date_key,
                    'products': []
                }
            
            forecast_data[date_key]['products'].append({
                'product_id': forecast.product.id,
                'product_name': forecast.product.name,
                'quantity': forecast.quantity_forecasted,
                'confidence': forecast.confidence or 0.85
            })
        
        forecasts_by_hospital.append({
            'hospital_id': hospital.id,
            'hospital_name': hospital.name,
            'forecast_data': list(forecast_data.values())
        })
    
    # ===== SHIPMENTS WITH ENTITY NAMES =====
    shipments = []
    for shipment in Shipment.objects.select_related('product').all():
        from_entity = shipment.from_entity
        to_entity = shipment.to_entity
        
        shipments.append({
            'id': shipment.id,
            'product_id': shipment.product.id,
            'product_name': shipment.product.name,
            'quantity': shipment.quantity,
            'status': shipment.status,
            'expected_delivery_date': shipment.expected_delivery_date.strftime('%Y-%m-%d'),
            'actual_delivery_date': shipment.actual_delivery_date.strftime('%Y-%m-%d') if shipment.actual_delivery_date else None,
            'from_entity_type': shipment.from_content_type.model,
            'from_entity_id': shipment.from_object_id,
            'from_entity_name': str(from_entity) if from_entity else 'Unknown',
            'to_entity_type': shipment.to_content_type.model,
            'to_entity_id': shipment.to_object_id,
            'to_entity_name': str(to_entity) if to_entity else 'Unknown',
        })
    
    # ===== RIPPLE ALERTS WITH ENTITY NAMES =====
    alerts = []
    for alert in RippleAlert.objects.select_related('shipment').all()[:100]:
        affected_entity = alert.affected_entity
        
        alerts.append({
            'id': alert.id,
            'shipment_id': alert.shipment.id,
            'alert_message': alert.alert_message,
            'timestamp': alert.timestamp.isoformat(),
            'priority': alert.priority,
            'impact_score': alert.impact_score,
            'affected_entity_type': alert.affected_content_type.model,
            'affected_entity_id': alert.affected_object_id,
            'affected_entity_name': str(affected_entity) if affected_entity else 'Unknown',
        })
    
    # ===== OPTIMIZATION ANALYSIS (AI-GENERATED INSIGHTS) =====
    optimization_analysis = generate_optimization_insights(shipments, alerts, forecasts_by_hospital)
    
    # ===== NOTIFICATIONS (EXISTING ONLY - DON'T CREATE NEW) =====
    recent_notifications = Notification.objects.filter(
        created_at__gte=timezone.now() - timedelta(days=7)
    ).order_by('-created_at')[:50]  # Increased to 50 for more history
    
    notifications = NotificationSerializer(recent_notifications, many=True).data
    
    # ===== ASSEMBLE RESPONSE =====
    response_data = {
        'demand_forecast': {
            'forecasts_by_hospital': forecasts_by_hospital
        },
        'shipments': shipments,
        'ripple_alerts': alerts,
        'optimization_analysis': optimization_analysis,
        'notifications': notifications,
        'metadata': {
            'generated_at': timezone.now().isoformat(),
            'total_hospitals': len(forecasts_by_hospital),
            'total_shipments': len(shipments),
            'total_alerts': len(alerts),
            'total_notifications': len(notifications)
        }
    }
    
    # Cache for 30 seconds
    cache.set(cache_key, response_data, 30)
    
    return Response(response_data)


def generate_optimization_insights(shipments, alerts, forecasts):
    """Generate AI-like optimization insights"""
    
    # Calculate metrics
    total_shipments = len(shipments)
    delayed_shipments = [s for s in shipments if s['status'] == 'delayed']
    delayed_count = len(delayed_shipments)
    on_time_rate = ((total_shipments - delayed_count) / total_shipments * 100) if total_shipments > 0 else 100
    
    critical_alerts = [a for a in alerts if a['impact_score'] >= 0.7]
    
    # Supplier analysis
    supplier_delays = {}
    for ship in delayed_shipments:
        if ship['from_entity_type'] == 'supplier':
            supplier_name = ship['from_entity_name']
            supplier_delays[supplier_name] = supplier_delays.get(supplier_name, 0) + 1
    
    worst_supplier = max(supplier_delays.items(), key=lambda x: x[1]) if supplier_delays else None
    
    # Generate recommendations
    recommendations = []
    
    if delayed_count > total_shipments * 0.15:
        recommendations.append({
            'priority': 'high',
            'category': 'shipment_optimization',
            'recommendation': f"High delay rate detected ({delayed_count}/{total_shipments} shipments). Consider activating backup suppliers.",
            'expected_improvement': "Reduce delays by 30-40%"
        })
    
    if worst_supplier:
        recommendations.append({
            'priority': 'high',
            'category': 'supplier_reallocation',
            'recommendation': f"Supplier '{worst_supplier[0]}' has {worst_supplier[1]} delayed shipments. Recommend reducing allocation by 20%.",
            'expected_improvement': f"Projected cost impact: +${worst_supplier[1] * 1250:.2f}, but -2 day lead time"
        })
    
    if len(critical_alerts) > 0:
        recommendations.append({
            'priority': 'critical',
            'category': 'stockout_prevention',
            'recommendation': f"{len(critical_alerts)} critical supply chain disruptions detected. Implement emergency procurement.",
            'expected_improvement': "Prevent stockouts at 3-5 hospitals"
        })
    
    # Route optimizations
    route_optimizations = {
        'cost_optimized_route': f"Consolidate {delayed_count} delayed shipments into bulk orders. Estimated savings: ${delayed_count * 450:.2f}",
        'time_optimized_route': f"Use express shipping for {len(critical_alerts)} critical shipments. Cost: +${len(critical_alerts) * 890:.2f}, Time saved: 3 days",
        'reliability_optimized_route': f"Switch to premium carriers for high-value equipment. Reliability improvement: +12%",
        'hybrid_route': f"Balanced approach: 60% cost-optimized, 40% time-optimized. Best ROI for current conditions."
    }
    
    return {
        'supplier_analysis': f"Current on-time delivery rate: {on_time_rate:.1f}%. {len(supplier_delays)} suppliers experiencing delays.",
        'metrics': {
            'on_time_rate': round(on_time_rate, 2),
            'total_delays': delayed_count,
            'critical_alerts': len(critical_alerts),
            'optimization_score': round(on_time_rate, 0)
        },
        'recommendations': recommendations,
        **route_optimizations
    }


# ===== NOTIFICATION ENDPOINTS =====

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['notification_type', 'category', 'is_read', 'hospital']
    ordering_fields = ['created_at', 'impact_score']
    ordering = ['-created_at']


@api_view(['POST'])
def mark_notification_read(request, notification_id):
    """Mark notification as read"""
    try:
        notification = Notification.objects.get(id=notification_id)
        notification.is_read = True
        notification.save()
        return Response({'status': 'success', 'message': 'Notification marked as read'})
    except Notification.DoesNotExist:
        return Response({'status': 'error', 'message': 'Notification not found'}, status=404)


@api_view(['POST'])
def acknowledge_notification(request, notification_id):
    """Acknowledge critical notification"""
    try:
        notification = Notification.objects.get(id=notification_id)
        notification.is_acknowledged = True
        notification.acknowledged_at = timezone.now()
        notification.acknowledged_by = request.data.get('user_id', 1)
        notification.save()
        return Response({'status': 'success', 'message': 'Notification acknowledged'})
    except Notification.DoesNotExist:
        return Response({'status': 'error', 'message': 'Notification not found'}, status=404)


@api_view(['POST'])
def mark_all_read(request):
    """Mark all notifications as read"""
    updated = Notification.objects.filter(is_read=False).update(is_read=True)
    return Response({'status': 'success', 'message': f'{updated} notifications marked as read'})


# ===== OPTIMIZATION APPROVAL ENDPOINTS =====

class OptimizationRecordViewSet(viewsets.ModelViewSet):
    queryset = OptimizationRecord.objects.all()
    serializer_class = OptimizationRecordSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'optimization_type']
    ordering_fields = ['created_at']
    ordering = ['-created_at']


@api_view(['POST'])
def approve_optimization(request, optimization_id):
    """Approve an optimization"""
    try:
        optimization = OptimizationRecord.objects.get(id=optimization_id)
        optimization.status = 'approved'
        optimization.approved_by = request.data.get('user_id', 1)
        optimization.approved_at = timezone.now()
        optimization.save()
        
        # Create notification
        Notification.objects.create(
            notification_type='info',
            category='optimization',
            title=f"Optimization Approved: {optimization.title}",
            message=f"Optimization #{optimization.id} has been approved and will be executed.",
            impact_score=0.6
        )
        
        return Response({'status': 'success', 'message': 'Optimization approved'})
    except OptimizationRecord.DoesNotExist:
        return Response({'status': 'error', 'message': 'Optimization not found'}, status=404)


@api_view(['POST'])
def reject_optimization(request, optimization_id):
    """Reject an optimization"""
    try:
        optimization = OptimizationRecord.objects.get(id=optimization_id)
        optimization.status = 'rejected'
        optimization.rejection_reason = request.data.get('reason', 'No reason provided')
        optimization.save()
        
        return Response({'status': 'success', 'message': 'Optimization rejected'})
    except OptimizationRecord.DoesNotExist:
        return Response({'status': 'error', 'message': 'Optimization not found'}, status=404)