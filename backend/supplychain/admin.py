from django.contrib import admin
from django.contrib.contenttypes.admin import GenericTabularInline
from .models import (
    Supplier,
    Manufacturer,
    Distributor,
    Hospital,
    Category,
    Product,
    Shipment,
    DelayEvent,
    DemandForecast,
    Inventory,
    Patient,
    RippleAlert,
)

# Inline to show related DelayEvents within a Shipment
class DelayEventInline(admin.TabularInline):
    model = DelayEvent
    extra = 1

@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'contact_info')
    search_fields = ('name', 'location')

@admin.register(Manufacturer)
class ManufacturerAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'contact_info')
    search_fields = ('name', 'location')

@admin.register(Distributor)
class DistributorAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'contact_info')
    search_fields = ('name', 'location')

@admin.register(Hospital)
class HospitalAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'contact_info')
    search_fields = ('name', 'location')

@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = ('name', 'hospital', 'condition', 'urgency_level')
    list_filter = ('urgency_level', 'hospital')
    search_fields = ('name', 'condition', 'hospital__name')

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'cost', 'lifespan_days')
    list_filter = ('category',)
    search_fields = ('name', 'category__name')

@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = ('product', 'quantity', 'status', 'get_from_entity', 'get_to_entity', 'expected_delivery_date', 'actual_delivery_date')
    list_filter = ('status', 'expected_delivery_date')
    search_fields = ('product__name',)
    inlines = [DelayEventInline]

    def get_from_entity(self, obj):
        return str(obj.from_entity)
    get_from_entity.short_description = 'From Entity'

    def get_to_entity(self, obj):
        return str(obj.to_entity)
    get_to_entity.short_description = 'To Entity'

@admin.register(DelayEvent)
class DelayEventAdmin(admin.ModelAdmin):
    list_display = ('shipment', 'delay_type', 'delay_duration', 'reason', 'impact_score', 'timestamp')
    list_filter = ('delay_type', 'timestamp')
    search_fields = ('shipment__product__name', 'reason')

@admin.register(DemandForecast)
class DemandForecastAdmin(admin.ModelAdmin):
    list_display = ('product', 'hospital', 'forecast_date', 'quantity_forecasted', 'confidence', 'forecast_type')
    list_filter = ('forecast_type', 'forecast_date')
    search_fields = ('product__name', 'hospital__name')

@admin.register(Inventory)
class InventoryAdmin(admin.ModelAdmin):
    list_display = ('product', 'quantity', 'get_entity', 'last_updated')
    list_filter = ('last_updated',)
    search_fields = ('product__name',)

    def get_entity(self, obj):
        return str(obj.entity)
    get_entity.short_description = 'Entity'


@admin.register(RippleAlert)
class RippleAlertAdmin(admin.ModelAdmin):
    list_display = ('shipment', 'get_affected_entity', 'alert_message', 'timestamp')
    list_filter = ('timestamp',)

    def get_affected_entity(self, obj):
        return str(obj.affected_entity)
    get_affected_entity.short_description = 'Affected Entity'
