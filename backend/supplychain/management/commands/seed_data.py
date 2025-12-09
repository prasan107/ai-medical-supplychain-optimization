import random
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.contrib.contenttypes.models import ContentType
from faker import Faker

from supplychain.models import (
    Supplier, Manufacturer, Distributor, Hospital,
    Category, Product, Shipment, DelayEvent,
    Patient, DemandForecast, Inventory
)

fake = Faker()

class Command(BaseCommand):
    help = 'Populate the database with synthetic data for the hospital supply chain'

    def handle(self, *args, **options):
        self.stdout.write("Deleting old data...")
        for model in [DelayEvent, Shipment, Inventory, DemandForecast, Patient, Product, Category, Supplier, Manufacturer, Distributor, Hospital]:
            model.objects.all().delete()

        self.stdout.write("Creating new data...")

        # 1. Create base entities
        suppliers = [Supplier.objects.create(
            name=fake.company(),
            location=fake.city(),
            contact_info=fake.phone_number()
        ) for _ in range(5)]

        manufacturers = [Manufacturer.objects.create(
            name=fake.company(),
            location=fake.city(),
            contact_info=fake.phone_number()
        ) for _ in range(3)]
        
        for manufacturer in manufacturers:
            manufacturer.supplier = random.choice(suppliers)
            manufacturer.save()
        self.stdout.write(f"✓ Linked {len(manufacturers)} manufacturers to suppliers")

        distributors = [Distributor.objects.create(
            name=fake.company(),
            location=fake.city(),
            contact_info=fake.phone_number()
        ) for _ in range(4)]
        
        for distributor in distributors:
            distributor.manufacturer = random.choice(manufacturers)
            distributor.save()
        self.stdout.write(f"✓ Linked {len(distributors)} distributors to manufacturers")

        hospitals = [Hospital.objects.create(
            name=f"{fake.city()} Hospital",
            location=fake.city(),
            contact_info=fake.phone_number()
        ) for _ in range(6)]
        
        for hospital in hospitals:
            hospital.distributor = random.choice(distributors)
            hospital.save()
        self.stdout.write(f"✓ Linked {len(hospitals)} hospitals to distributors")

        # 2. Create categories and products - NO DUPLICATES
        categories = []
        for cat_name in ['Medicines', 'Surgical Equipment', 'Diagnostics', 'PPE', 'Pharmaceuticals']:
            cat = Category.objects.create(name=cat_name)
            categories.append(cat)

        # Real medical product names - UNIQUE LIST
        medical_products = [
            'Ventilator',                   # Critical Care
    'Defibrillator',                # Emergency/Critical Care
    'Patient Monitor',              # ICU/Critical Care
    'Infusion Pump',                # Critical Drug Delivery
    'Syringe Pump',                 # Critical Drug Delivery
    'ECG Machine',                  # Diagnostic Equipment
    'Ultrasound Scanner',           # High-value Diagnostic
    'Dialysis Machine',             # High-demand Therapy Equipment
    'Anesthesia Machine',           # Surgical Equipment
    'Surgical Robot Consumables',   # High-value Consumables
    'Mobile X-Ray Unit',            # Diagnostic Equipment
    'Oxygen Concentrator',          # Critical Respiratory Support
    'IV Fluid Bags (Large)',        # High-volume Consumable
    'Advanced Surgical Instrument Kit', # High-value Surgical Item
    'Blood Transfusion Set'
        ]
        
        products = []
        used_names = set()
        
        for i in range(10):
            # Get unique product name
            available_names = [name for name in medical_products if name not in used_names]
            if not available_names:
                break
            
            prod_name = available_names[i % len(available_names)]
            used_names.add(prod_name)
            
            prod = Product.objects.create(
                name=prod_name,
                category=random.choice(categories),
                description=fake.text(max_nb_chars=100),
                cost=round(random.uniform(10, 1000), 2),
                lifespan_days=random.randint(30, 365)
            )
            products.append(prod)

        self.stdout.write(f"✓ Created {len(products)} unique products: {[p.name for p in products]}")

        # Link products to manufacturers
        for manufacturer in manufacturers:
            manufacturer.products.set(products[:random.randint(2, 5)])
            manufacturer.save()

        # Get ContentType for entities
        supplier_ct = ContentType.objects.get_for_model(Supplier)
        manufacturer_ct = ContentType.objects.get_for_model(Manufacturer)
        distributor_ct = ContentType.objects.get_for_model(Distributor)
        hospital_ct = ContentType.objects.get_for_model(Hospital)

        # 3. CREATE SHIPMENTS
        self.stdout.write("Creating shipments...")
        shipments = []
        current_date = datetime.now()
        
        for i in range(60):
            product = random.choice(products)
            quantity = random.randint(1, 100)
            
            stage = random.choice(['supplier_to_manufacturer', 'manufacturer_to_distributor', 'distributor_to_hospital'])
            
            if stage == 'supplier_to_manufacturer':
                from_entity = random.choice(suppliers)
                to_entity = random.choice(manufacturers)
                from_ct = supplier_ct
                to_ct = manufacturer_ct
            elif stage == 'manufacturer_to_distributor':
                from_entity = random.choice(manufacturers)
                to_entity = random.choice(distributors)
                from_ct = manufacturer_ct
                to_ct = distributor_ct
            else:
                from_entity = random.choice(distributors)
                to_entity = random.choice(hospitals)
                from_ct = distributor_ct
                to_ct = hospital_ct
            
            shipment_scenario = random.choice([
                'future_scheduled', 'future_scheduled', 'future_scheduled',  # 50%
                'current_in_transit', 'current_in_transit',  # 30%
                'recent_delivered',  # 15%
                'delayed_critical',  # 5%
            ])
            
            if shipment_scenario == 'future_scheduled':
                expected_delivery = current_date.date() + timedelta(days=random.randint(1, 15))
                actual_delivery = None
                status = 'in_transit'
            elif shipment_scenario == 'current_in_transit':
                expected_delivery = current_date.date() + timedelta(days=random.randint(-2, 5))
                actual_delivery = None
                status = 'in_transit'
            elif shipment_scenario == 'recent_delivered':
                expected_delivery = current_date.date() - timedelta(days=random.randint(1, 10))
                actual_delivery = expected_delivery + timedelta(days=random.randint(0, 2))
                status = 'delivered'
            else:
                expected_delivery = current_date.date() - timedelta(days=random.randint(3, 15))
                actual_delivery = None
                status = 'delayed'
            
            shipment = Shipment.objects.create(
                product=product,
                quantity=quantity,
                from_content_type=from_ct,
                from_object_id=from_entity.id,
                to_content_type=to_ct,
                to_object_id=to_entity.id,
                expected_delivery_date=expected_delivery,
                actual_delivery_date=actual_delivery,
                status=status,
                route=f"Route from {from_entity.location} to {to_entity.location}",
                vehicle_type=random.choice(['Truck', 'Van', 'Bike', 'Drone', 'Ship'])
            )
            shipments.append(shipment)

        # 4. Create critical delayed scenarios
        self.stdout.write("Creating critical delay scenarios...")
        critical_products = products[:3]
        critical_hospitals = hospitals[:3]
        
        for i, (product, hospital) in enumerate(zip(critical_products, critical_hospitals)):
            delay_days = [5, 10, 15][i]
            expected_date = current_date.date() - timedelta(days=delay_days)
            
            critical_shipment = Shipment.objects.create(
                product=product,
                quantity=random.randint(50, 150),
                from_content_type=distributor_ct,
                from_object_id=random.choice(distributors).id,
                to_content_type=hospital_ct,
                to_object_id=hospital.id,
                expected_delivery_date=expected_date,
                actual_delivery_date=None,
                status='delayed',
                route=f"CRITICAL: Emergency supply to {hospital.name}",
                vehicle_type="Emergency transport"
            )
            
            DelayEvent.objects.create(
                shipment=critical_shipment,
                delay_type='transit_delay',
                delay_duration=timedelta(days=delay_days),
                reason=f"Critical disruption - capacity exceeded",
                impact_score=0.7 + (i * 0.1)
            )

        # 5. Create DelayEvents for delayed shipments
        delay_types = ['supplier_delay', 'manufacturing_delay', 'transit_delay', 'customs_delay', 'other']
        for shipment in shipments:
            if shipment.status == 'delayed':
                delay_duration_days = (datetime.now().date() - shipment.expected_delivery_date).days
                DelayEvent.objects.create(
                    shipment=shipment,
                    delay_type=random.choice(delay_types),
                    delay_duration=timedelta(days=delay_duration_days),
                    reason=fake.sentence(),
                    impact_score=round(random.uniform(0.4, 0.9), 2)
                )

        # 6. Create Patients
        urgencies = ['critical', 'urgent', 'stable']
        for hospital in hospitals:
            for _ in range(random.randint(5, 15)):
                Patient.objects.create(
                    name=fake.name(),
                    hospital=hospital,
                    condition=fake.sentence(nb_words=5),
                    urgency_level=random.choice(urgencies)
                )

        # 7. Create 30-DAY FORECASTS (FOR 14 & 30 DAY FILTERS)
        self.stdout.write("Creating 30-day demand forecasts...")
        forecast_types = ['daily', 'weekly', 'event']
        forecast_count = 0
        
        for hospital in hospitals:
            for product in products:
                for day in range(30):  # 30 days instead of random
                    forecast_date = datetime.now().date() + timedelta(days=day + 1)
                    
                    DemandForecast.objects.create(
                        product=product,
                        hospital=hospital,
                        forecast_date=forecast_date,
                        quantity_forecasted=random.randint(10, 300),
                        confidence=round(random.uniform(0.6, 0.95), 2),
                        forecast_type=random.choice(forecast_types)
                    )
                    forecast_count += 1

        self.stdout.write(f"✓ Created {forecast_count} forecasts (30 days × {len(hospitals)} hospitals × {len(products)} products)")

        # 8. Create Inventory
        entity_cts = [supplier_ct, manufacturer_ct, distributor_ct, hospital_ct]
        for ct in entity_cts:
            model_class = ct.model_class()
            entities = model_class.objects.all()
            for entity in entities:
                for product in products:
                    base_quantity = random.randint(10, 200)
                    if ct == hospital_ct:
                        base_quantity = random.randint(5, 50)
                        
                    Inventory.objects.create(
                        entity_content_type=ct,
                        entity_object_id=entity.id,
                        product=product,
                        quantity=base_quantity
                    )

        # 9. Add more in-transit shipments
        for _ in range(20):
            product = random.choice(products)
            from_entity = random.choice(distributors)
            to_entity = random.choice(hospitals)
            days_ahead = random.choice([1, 2, 3, 4, 5])
            expected_delivery = current_date.date() + timedelta(days=days_ahead)
            
            Shipment.objects.create(
                product=product,
                quantity=random.randint(20, 80),
                from_content_type=distributor_ct,
                from_object_id=from_entity.id,
                to_content_type=hospital_ct,
                to_object_id=to_entity.id,
                expected_delivery_date=expected_delivery,
                actual_delivery_date=None,
                status='in_transit',
                route=f"Active: {from_entity.location} → {to_entity.location}",
                vehicle_type=random.choice(['Express Truck', 'Standard Delivery', 'Priority Transport'])
            )

        # Summary
        total_shipments = Shipment.objects.count()
        in_transit = Shipment.objects.filter(status='in_transit').count()
        delayed = Shipment.objects.filter(status='delayed').count()
        delivered = Shipment.objects.filter(status='delivered').count()
        
        self.stdout.write(f"\n{'='*60}")
        self.stdout.write(self.style.SUCCESS("✓ DATA CREATION COMPLETE"))
        self.stdout.write(f"{'='*60}")
        self.stdout.write(f"Products: {len(products)} unique items")
        self.stdout.write(f"Forecasts: {forecast_count} (30 days coverage)")
        self.stdout.write(f"Shipments: {total_shipments}")
        self.stdout.write(f"  - In Transit: {in_transit} ({in_transit/total_shipments*100:.1f}%)")
        self.stdout.write(f"  - Delayed: {delayed} ({delayed/total_shipments*100:.1f}%)")
        self.stdout.write(f"  - Delivered: {delivered} ({delivered/total_shipments*100:.1f}%)")
        self.stdout.write(f"{'='*60}\n")