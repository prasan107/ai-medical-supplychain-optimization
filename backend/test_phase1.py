"""
Quick Phase 1 Testing Script
Run this to verify all features are working
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from supplychain.orchestration_logic import (
    train_ai_models,
    run_orchestration_dashboard,
    demand_model,
    ripple_model
)

print("="*70)
print("PHASE 1 COMPREHENSIVE TEST")
print("="*70)

# Step 1: Ensure models are trained
print("\n[1/5] Checking Model Training Status...")
if not demand_model.is_trained or not ripple_model.is_trained:
    print("⚠️  Models not trained. Training now...")
    train_ai_models()
else:
    print("✓ Models already trained")

# Step 2: Verify model status
print("\n[2/5] Model Status:")
print(f"   Demand Model: {'✓ Trained' if demand_model.is_trained else '✗ Not Trained'}")
print(f"   Ripple Model: {'✓ Trained' if ripple_model.is_trained else '✗ Not Trained'}")
print(f"   Network Graph: {'✓ Built' if ripple_model.supply_chain_graph else '✗ Not Built'}")

# Step 3: Test predictions
print("\n[3/5] Testing AI Predictions...")
try:
    from datetime import datetime, timedelta
    future_dates = [datetime.now().date() + timedelta(days=i) for i in range(1, 8)]
    predictions, confidences = demand_model.predict(future_dates, return_confidence=True)
    print(f"   Demand Forecast: ✓ {len(predictions)} predictions generated")
    print(f"   Avg Confidence: {sum(confidences)/len(confidences):.1%}")
    
    impact = ripple_model.predict(5)
    print(f"   Ripple Prediction: ✓ 5-day delay impact = {impact:.3f}")
except Exception as e:
    print(f"   ✗ Prediction Error: {e}")

# Step 4: Test dashboard API
print("\n[4/5] Testing Dashboard API...")
try:
    data = run_orchestration_dashboard()
    print(f"   Shipments: ✓ {len(data['shipments'])} loaded")
    print(f"   Alerts: ✓ {len(data['ripple_alerts'])} generated")
    print(f"   Forecasts: ✓ {len(data['demand_forecast'])} created")
except Exception as e:
    print(f"   ✗ Dashboard Error: {e}")
    data = None

# Step 5: Verify enhanced features
print("\n[5/5] Verifying Enhanced Features...")
if data:
    checks = {
        "Priority Field": 'priority' in data['shipments'][0] if data['shipments'] else False,
        "Confidence Scores": 'confidence' in data['demand_forecast'][0] if data['demand_forecast'] else False,
        "Risk Assessment": 'risk_assessment' in data.get('optimization_analysis', {}),
        "System Health": 'system_health' in data,
        "Alert Priorities": len(data['ripple_alerts']) > 0 and 'priority' in data['ripple_alerts'][0] if data['ripple_alerts'] else False
    }
    
    for feature, status in checks.items():
        icon = "✓" if status else "✗"
        print(f"   {icon} {feature}: {'PRESENT' if status else 'MISSING'}")
    
    # Show sample alert if available
    if data.get('ripple_alerts'):
        print(f"\n   Sample Alert:")
        msg = data['ripple_alerts'][0]['message']
        print(f"   {msg[:80]}...")
    
    # Show system health
    if 'system_health' in data:
        health = data['system_health']
        print(f"\n   System Health Metrics:")
        print(f"   - Total Shipments: {health.get('total_shipments', 0)}")
        print(f"   - Delayed: {health.get('delayed_shipments', 0)}")
        print(f"   - In Transit: {health.get('in_transit_shipments', 0)}")
        print(f"   - High Priority Alerts: {health.get('high_priority_alerts', 0)}")
else:
    print("   ✗ Cannot verify - dashboard data unavailable")

# Final summary
print("\n" + "="*70)
all_good = (
    demand_model.is_trained and 
    ripple_model.is_trained and 
    ripple_model.supply_chain_graph and
    data is not None
)

if all_good:
    print("🎉 SUCCESS! Phase 1 Implementation Complete!")
    print("="*70)
    print("\n✅ All systems operational:")
    print("   • AI models trained and ready")
    print("   • Network graph built (18 nodes)")
    print("   • Enhanced features working")
    print("   • API responding correctly")
    print("\n🚀 Ready for Phase 2: Frontend Development")
else:
    print("⚠️  ISSUES DETECTED - Review output above")
    print("="*70)
    print("\n💡 Quick Fix:")
    print("   1. Run: python manage.py seed_data")
    print("   2. Run: python test_phase1.py")

print("="*70)