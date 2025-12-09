from django.db import models
from django.contrib.contenttypes.models import ContentType
from django.contrib.contenttypes.fields import GenericForeignKey


class TimestampedModel(models.Model):
    """Abstract base class with created/updated timestamps."""
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        abstract = True


class Supplier(TimestampedModel):
    name = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    contact_info = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Supplier: {self.name}"


class Manufacturer(TimestampedModel):
    supplier = models.ForeignKey(
        Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name="manufacturers"
    )
    name = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    contact_info = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Manufacturer: {self.name}"


class Distributor(TimestampedModel):
    manufacturer = models.ForeignKey(
        Manufacturer, on_delete=models.SET_NULL, null=True, blank=True, related_name="distributors"
    )
    name = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    contact_info = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Distributor: {self.name}"


class Hospital(TimestampedModel):
    distributor = models.ForeignKey(
        Distributor, on_delete=models.SET_NULL, null=True, blank=True, related_name="hospitals"
    )
    name = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    contact_info = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Hospital: {self.name}"


class Category(TimestampedModel):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name


class Product(TimestampedModel):
    name = models.CharField(max_length=100)
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True)
    description = models.TextField(blank=True)
    cost = models.DecimalField(max_digits=10, decimal_places=2, help_text="Cost per unit")
    lifespan_days = models.PositiveIntegerField(null=True, blank=True, help_text="Useful lifespan in days")
    manufacturer = models.ForeignKey(
        Manufacturer, on_delete=models.SET_NULL, null=True, blank=True, related_name="products"
    )

    def __str__(self):
        return self.name


class Shipment(TimestampedModel):
    STATUS_CHOICES = [
        ('on_time', 'On Time'),
        ('delayed', 'Delayed'),
        ('in_transit', 'In Transit'),
        ('delivered', 'Delivered'),
    ]

    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()

    from_content_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        related_name='shipment_from'
    )
    from_object_id = models.PositiveIntegerField()
    from_entity = GenericForeignKey('from_content_type', 'from_object_id')

    to_content_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        related_name='shipment_to'
    )
    to_object_id = models.PositiveIntegerField()
    to_entity = GenericForeignKey('to_content_type', 'to_object_id')

    expected_delivery_date = models.DateField()
    actual_delivery_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='in_transit')
    route = models.TextField(blank=True, help_text="Details of the shipment route")
    vehicle_type = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"{self.product.name} shipment from {self.from_entity} to {self.to_entity}"


class DelayEvent(TimestampedModel):
    DELAY_CHOICES = [
        ('supplier_delay', 'Supplier Delay'),
        ('manufacturing_delay', 'Manufacturing Delay'),
        ('transit_delay', 'Transit Delay'),
        ('customs_delay', 'Customs Delay'),
        ('other', 'Other'),
    ]

    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name='delays')
    delay_type = models.CharField(max_length=50, choices=DELAY_CHOICES)
    delay_duration = models.DurationField(help_text="How long the delay was (e.g., '1 day 0:00:00')")
    reason = models.TextField(blank=True)
    impact_score = models.FloatField(default=0.0, help_text="A score (0 to 1) representing the severity of the ripple effect impact")
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Delay on {self.shipment} - {self.delay_type}"


class Patient(TimestampedModel):
    URGENCY_CHOICES = [
        ('critical', 'Critical'),
        ('urgent', 'Urgent'),
        ('stable', 'Stable'),
    ]
    name = models.CharField(max_length=100)
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE)
    condition = models.CharField(max_length=100)
    urgency_level = models.CharField(max_length=20, choices=URGENCY_CHOICES)

    def __str__(self):
        return f"Patient: {self.name} at {self.hospital.name}"


class DemandForecast(TimestampedModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE)
    forecast_date = models.DateField()
    quantity_forecasted = models.PositiveIntegerField()
    confidence = models.FloatField(null=True, blank=True, help_text="Confidence level of forecast (0 to 1)")
    forecast_type = models.CharField(
        max_length=20,
        choices=[('daily', 'Daily'), ('weekly', 'Weekly'), ('event', 'Event-Based')],
        default='daily'
    )

    def __str__(self):
        return f"Forecast for {self.product.name} at {self.hospital.name} on {self.forecast_date}"


class Inventory(TimestampedModel):
    entity_content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    entity_object_id = models.PositiveIntegerField()
    entity = GenericForeignKey('entity_content_type', 'entity_object_id')

    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=0)
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('entity_content_type', 'entity_object_id', 'product')
        verbose_name_plural = "Inventories"

    def __str__(self):
        return f"Inventory of {self.product.name} at {self.entity}: {self.quantity}"


# supplychain/models.py - ADD THESE CHANGES

# Update RippleAlert model (add missing fields)
class RippleAlert(models.Model):
    PRIORITY_CHOICES = [
        (1, 'Low'),
        (2, 'Medium'),
        (3, 'High'),
    ]
    
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name='ripple_alerts')
    alert_message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    
    # NEW FIELDS
    priority = models.IntegerField(choices=PRIORITY_CHOICES, default=2)
    impact_score = models.FloatField(default=0.5, help_text="Impact score 0.0 to 1.0")

    affected_content_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        related_name='ripple_alerts'
    )
    affected_object_id = models.PositiveIntegerField()
    affected_entity = GenericForeignKey('affected_content_type', 'affected_object_id')

    def __str__(self):
        return f"Alert for {self.shipment} at {self.affected_entity}"


# NEW MODEL: Notification System
class Notification(TimestampedModel):
    NOTIFICATION_TYPE_CHOICES = [
        ('critical', 'Critical'),
        ('warning', 'Warning'),
        ('info', 'Info'),
    ]
    
    CATEGORY_CHOICES = [
        ('stockout', 'Stockout Alert'),
        ('shipment_delay', 'Shipment Delay'),
        ('optimization', 'Optimization Applied'),
        ('forecast', 'Forecast Update'),
        ('system', 'System Notification'),
    ]
    
    # User ID (for future role-based filtering - for now, null = global)
    user_id = models.IntegerField(null=True, blank=True, help_text="User ID for targeted notifications")
    
    # Hospital scope (null = all hospitals)
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE, null=True, blank=True)
    
    # Notification details
    notification_type = models.CharField(max_length=20, choices=NOTIFICATION_TYPE_CHOICES, default='info')
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='system')
    title = models.CharField(max_length=255)
    message = models.TextField()
    action_url = models.CharField(max_length=500, blank=True, help_text="Link to relevant page")
    
    # Metadata
    impact_score = models.FloatField(default=0.0, help_text="0.0 to 1.0")
    
    # Affected entity (generic relation)
    affected_content_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='notifications_affected'
    )
    affected_object_id = models.PositiveIntegerField(null=True, blank=True)
    affected_entity = GenericForeignKey('affected_content_type', 'affected_object_id')
    
    # Status tracking
    is_read = models.BooleanField(default=False)
    is_acknowledged = models.BooleanField(default=False)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    acknowledged_by = models.IntegerField(null=True, blank=True, help_text="User ID who acknowledged")
    
    # Auto-delete after 30 days
    expires_at = models.DateTimeField(null=True, blank=True)
    
    # Email tracking (for future Phase 3)
    email_sent = models.BooleanField(default=False)
    email_sent_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user_id', 'is_read', '-created_at']),
            models.Index(fields=['hospital', '-created_at']),
            models.Index(fields=['notification_type', '-created_at']),
        ]
    
    def __str__(self):
        return f"{self.notification_type.upper()}: {self.title}"


# NEW MODEL: Optimization Tracking
class OptimizationRecord(TimestampedModel):
    STATUS_CHOICES = [
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('executing', 'Executing'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
        ('failed', 'Failed'),
    ]
    
    OPTIMIZATION_TYPE_CHOICES = [
        ('supplier_allocation', 'Supplier Allocation'),
        ('route_optimization', 'Route Optimization'),
        ('inventory_rebalance', 'Inventory Rebalance'),
        ('demand_adjustment', 'Demand Adjustment'),
    ]
    
    optimization_type = models.CharField(max_length=50, choices=OPTIMIZATION_TYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Details
    title = models.CharField(max_length=255)
    description = models.TextField()
    recommendation = models.TextField(help_text="AI-generated recommendation")
    
    # Impact analysis
    expected_cost_impact = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    expected_time_impact = models.CharField(max_length=100, blank=True, help_text="e.g., '-2 days'")
    risk_level = models.CharField(max_length=20, choices=[('low', 'Low'), ('medium', 'Medium'), ('high', 'High')], default='medium')
    
    # Affected entities (JSON field to store multiple entities)
    affected_entities = models.JSONField(default=dict, help_text="List of affected entities")
    
    # Approval tracking
    approved_by = models.IntegerField(null=True, blank=True, help_text="User ID who approved")
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    
    # Execution tracking
    execution_started_at = models.DateTimeField(null=True, blank=True)
    execution_completed_at = models.DateTimeField(null=True, blank=True)
    actual_cost_impact = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    
    # Expiration (auto-reject if not approved within time limit)
    expires_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.optimization_type} - {self.status}"