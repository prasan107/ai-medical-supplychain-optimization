from rest_framework import serializers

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
    Notification,
    OptimizationRecord,
)


# -------- Core entities --------

class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = '__all__'


class ManufacturerSerializer(serializers.ModelSerializer):
    # Show nested supplier read-only; accept supplier_id for writes
    supplier = SupplierSerializer(read_only=True)
    supplier_id = serializers.PrimaryKeyRelatedField(
        queryset=Supplier.objects.all(),
        source="supplier",
        write_only=True
    )

    class Meta:
        model = Manufacturer
        fields = '__all__'


class DistributorSerializer(serializers.ModelSerializer):
    manufacturer = ManufacturerSerializer(read_only=True)
    manufacturer_id = serializers.PrimaryKeyRelatedField(
        queryset=Manufacturer.objects.all(),
        source="manufacturer",
        write_only=True
    )

    class Meta:
        model = Distributor
        fields = '__all__'


class HospitalSerializer(serializers.ModelSerializer):
    distributor = DistributorSerializer(read_only=True)
    distributor_id = serializers.PrimaryKeyRelatedField(
        queryset=Distributor.objects.all(),
        source="distributor",
        write_only=True
    )

    class Meta:
        model = Hospital
        fields = '__all__'


class PatientSerializer(serializers.ModelSerializer):
    hospital = HospitalSerializer(read_only=True)
    hospital_id = serializers.PrimaryKeyRelatedField(
        queryset=Hospital.objects.all(),
        source="hospital",
        write_only=True
    )

    class Meta:
        model = Patient
        fields = '__all__'


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        write_only=True,
        allow_null=True
    )

    class Meta:
        model = Product
        fields = '__all__'


# -------- Events / Flows --------

class DelayEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = DelayEvent
        fields = '__all__'


class ShipmentSerializer(serializers.ModelSerializer):
    # Expose product nested + product_id for writes
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        source="product",
        write_only=True
    )

    # Helpful representations for the generic endpoints
    from_entity = serializers.SerializerMethodField()
    to_entity = serializers.SerializerMethodField()

    class Meta:
        model = Shipment
        fields = '__all__'

    def get_from_entity(self, obj):
        return {
            'name': str(obj.from_entity) if getattr(obj, "from_entity", None) else None,
            'type': obj.from_content_type.model if getattr(obj, "from_content_type", None) else None,
            'id': obj.from_object_id if hasattr(obj, "from_object_id") else None,
        }

    def get_to_entity(self, obj):
        return {
            'name': str(obj.to_entity) if getattr(obj, "to_entity", None) else None,
            'type': obj.to_content_type.model if getattr(obj, "to_content_type", None) else None,
            'id': obj.to_object_id if hasattr(obj, "to_object_id") else None,
        }


class DemandForecastSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    hospital = HospitalSerializer(read_only=True)

    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        source="product",
        write_only=True
    )
    hospital_id = serializers.PrimaryKeyRelatedField(
        queryset=Hospital.objects.all(),
        source="hospital",
        write_only=True
    )

    class Meta:
        model = DemandForecast
        fields = '__all__'


class InventorySerializer(serializers.ModelSerializer):
    entity = serializers.SerializerMethodField()
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        source="product",
        write_only=True
    )

    class Meta:
        model = Inventory
        fields = '__all__'

    def get_entity(self, obj):
        return str(obj.entity) if getattr(obj, "entity", None) else None


class RippleAlertSerializer(serializers.ModelSerializer):
    affected_entity = serializers.SerializerMethodField()
    affected_entity_type = serializers.SerializerMethodField()

    class Meta:
        model = RippleAlert
        fields = '__all__'

    def get_affected_entity(self, obj):
        return str(obj.affected_entity) if getattr(obj, "affected_entity", None) else None

    def get_affected_entity_type(self, obj):
        return obj.affected_content_type.model if getattr(obj, "affected_content_type", None) else None


# -------- Notifications / Optimization --------

class NotificationSerializer(serializers.ModelSerializer):
    affected_entity_type = serializers.SerializerMethodField()
    affected_entity_name = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = '__all__'

    def get_affected_entity_type(self, obj):
        return obj.affected_content_type.model if getattr(obj, "affected_content_type", None) else None

    def get_affected_entity_name(self, obj):
        return str(obj.affected_entity) if getattr(obj, "affected_entity", None) else None


class OptimizationRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = OptimizationRecord
        fields = '__all__'
