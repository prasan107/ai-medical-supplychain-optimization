# supplychain/urls.py

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from supplychain import views
from supplychain.orchestration_views import (
    OrchestrationDashboard,
    ClearCache,
    HealthCheck,
)

router = DefaultRouter()
router.register(r'suppliers', views.SupplierViewSet)
router.register(r'manufacturers', views.ManufacturerViewSet)
router.register(r'distributors', views.DistributorViewSet)
router.register(r'hospitals', views.HospitalViewSet)
router.register(r'products', views.ProductViewSet)
router.register(r'shipments', views.ShipmentViewSet)
router.register(r'delay-events', views.DelayEventViewSet)
router.register(r'demand-forecasts', views.DemandForecastViewSet)
router.register(r'categories', views.CategoryViewSet)
router.register(r'inventories', views.InventoryViewSet)
router.register(r'ripple-alerts', views.RippleAlertViewSet)
router.register(r'patients', views.PatientViewSet)

# NEW viewsets
router.register(r'notifications', views.NotificationViewSet, basename='notification')
router.register(r'optimizations', views.OptimizationRecordViewSet, basename='optimization')

urlpatterns = [
    # ===== SPECIFIC ROUTES FIRST (Before router.urls) =====
    # IMPORTANT: These must come BEFORE router.urls to avoid being caught by the router
    
    # Orchestration (days param support)
    path('orchestration-dashboard/', OrchestrationDashboard.as_view(), name='orchestration-dashboard'),

    # Utilities
    path('clear-cache/', ClearCache.as_view(), name='clear-cache'),
    path('health/', HealthCheck.as_view(), name='health-check'),

    # Notification actions (must come before router.urls)
    # IMPORTANT: Use underscores to match frontend API calls
    path('notifications/mark_all_read/', views.mark_all_read, name='mark-all-read'),
    path('notifications/<int:notification_id>/mark_read/', views.mark_notification_read, name='mark-notification-read'),
    path('notifications/<int:notification_id>/acknowledge/', views.acknowledge_notification, name='acknowledge-notification'),

    # Optimization actions
    path('optimizations/<int:optimization_id>/approve/', views.approve_optimization, name='approve-optimization'),
    path('optimizations/<int:optimization_id>/reject/', views.reject_optimization, name='reject-optimization'),
    
    # ===== ROUTER URLS LAST (Catches everything else) =====
    path('', include(router.urls)),
]