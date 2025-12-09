import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

application = get_wsgi_application()

# Pre-train AI models on server startup
try:
    from supplychain.orchestration_logic import train_ai_models
    print("🔄 Pre-training AI models on startup...")
    train_ai_models()
    print("✅ AI models ready!")
except Exception as e:
    print(f"⚠️ Model training failed: {e}")