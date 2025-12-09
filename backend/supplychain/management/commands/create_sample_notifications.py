# supplychain/management/commands/create_sample_notifications.py

from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from supplychain.models import Notification, Hospital, Shipment
from django.contrib.contenttypes.models import ContentType

class Command(BaseCommand):
    help = 'Create sample notifications for testing'

    def handle(self, *args, **options):
        # Clear existing notifications
        Notification.objects.all().delete()
        
        hospitals = list(Hospital.objects.all()[:3])
        shipments = list(Shipment.objects.filter(status='delayed')[:5])
        
        # Critical stockout alert
        if hospitals:
            Notification.objects.create(
                notification_type='critical',
                category='stockout',
                title='Critical Stockout Alert - ECG Machines',
                message=f'{hospitals[0].name} has less than 2 days supply of ECG Machines. Immediate action required.',
                impact_score=0.92,
                hospital=hospitals[0],
                affected_content_type=ContentType.objects.get_for_model(hospitals[0]),
                affected_object_id=hospitals[0].id,
                expires_at=timezone.now() + timedelta(hours=6)
            )
        
        # Shipment delay warning
        if shipments:
            Notification.objects.create(
                notification_type='warning',
                category='shipment_delay',
                title='Shipment Delay - PPE Kit',
                message=f'Shipment #{shipments[0].id} is delayed by 3 days. Expected delivery postponed.',
                impact_score=0.65,
                affected_content_type=ContentType.objects.get_for_model(shipments[0]),
                affected_object_id=shipments[0].id
            )
        
        # Optimization applied
        Notification.objects.create(
            notification_type='info',
            category='optimization',
            title='Route Optimization Applied',
            message='AI-powered route optimization has been applied to 15 active shipments. Expected cost savings: $12,450.',
            impact_score=0.55
        )
        
        # Forecast update
        if hospitals:
            Notification.objects.create(
                notification_type='info',
                category='forecast',
                title='Demand Forecast Updated',
                message=f'Demand forecast for {hospitals[1].name} has been updated based on new data. Review recommended.',
                impact_score=0.35,
                hospital=hospitals[1]
            )
        
        # System notification
        Notification.objects.create(
            notification_type='info',
            category='system',
            title='Weekly Supply Chain Report Available',
            message='Your weekly supply chain performance report is ready for review.',
            impact_score=0.20
        )
        
        self.stdout.write(self.style.SUCCESS('✅ Created 5 sample notifications'))