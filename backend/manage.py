#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys

def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
    
    # Pre-train models for runserver command
    if 'runserver' in sys.argv:
        try:
            from supplychain.orchestration_logic import train_ai_models
            print("🔄 Pre-training AI models...")
            train_ai_models()
            print("✅ Models ready!")
        except:
            pass  # Fail silently, will train on first request
    
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)

if __name__ == '__main__':
    main()