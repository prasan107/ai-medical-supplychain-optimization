"""
UPDATED Orchestration Views with Days Parameter Support
- Supports ?days=7/14/30 from frontend
- Caches per days value
- Example: /api/orchestration-dashboard/?days=14
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.core.cache import cache
import time

from .orchestration_logic import run_orchestration_dashboard, train_ai_models

# Global flags
_ai_models_trained = False
_training_in_progress = False


class OrchestrationDashboard(APIView):
    """
    OPTIMIZED API with days parameter support
    
    Query Parameters:
    - days: Number of forecast days (1, 7, 14, 30) - default: 7
    
    Example URLs:
    - /api/orchestration-dashboard/  (7 days default)
    - /api/orchestration-dashboard/?days=14
    - /api/orchestration-dashboard/?days=30
    """

    def get(self, request, *args, **kwargs):
        global _ai_models_trained, _training_in_progress

        try:
            # ==========================================
            # STEP 0: Parse days parameter
            # ==========================================
            try:
                days = int(request.GET.get('days', 7))
                if days not in [1, 7, 14, 30]:
                    days = 7  # Fallback
            except (ValueError, TypeError):
                days = 7

            print("Received days param:", request.GET.get('days'))  # Debug print

            
            # ==========================================
            # STEP 1: Train AI models ONCE
            # ==========================================
            if not _ai_models_trained and not _training_in_progress:
                _training_in_progress = True
                print("\n" + "=" * 70)
                print("🔄 FIRST REQUEST: Training AI models...")
                print("=" * 70)
                
                start_time = time.time()
                train_ai_models()
                elapsed = time.time() - start_time
                
                _ai_models_trained = True
                _training_in_progress = False
                
                print(f"✅ AI models trained in {elapsed:.2f}s")
                print("=" * 70 + "\n")
            
            # Wait if training
            wait_count = 0
            while _training_in_progress and wait_count < 30:
                time.sleep(0.5)
                wait_count += 1
            
            if wait_count >= 30:
                return Response(
                    {
                        "error": "AI models still initializing. Please refresh.",
                        "status": "training"
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )
            
            # ==========================================
            # STEP 2: Check cache (separate cache per days)
            # ==========================================
            cache_key = f'dashboard_data_v2_{days}days'
            cached_data = cache.get(cache_key)
            
            if cached_data is not None:
                print(f"⚡ Serving CACHED data ({days} days)")
                return Response(cached_data, status=status.HTTP_200_OK)
            
            # ==========================================
            # STEP 3: Fetch fresh data with days parameter
            # ==========================================
            print(f"🔄 Cache expired. Fetching fresh data ({days} days)...")
            start_time = time.time()
            
            dashboard_data = run_orchestration_dashboard(days=days)
            
            elapsed = time.time() - start_time
            print(f"✅ Fresh data fetched in {elapsed:.2f}s")
            
            # ==========================================
            # STEP 4: Cache for 30 seconds
            # ==========================================
            cache.set(cache_key, dashboard_data, timeout=30)
            print(f"💾 Data cached for 30 seconds ({days} days)")
            
            return Response(dashboard_data, status=status.HTTP_200_OK)

        except Exception as e:
            print(f"\n❌ ERROR: {str(e)}\n")
            import traceback
            traceback.print_exc()
            
            return Response(
                {
                    "error": f"Failed to fetch dashboard data: {str(e)}",
                    "timestamp": time.time()
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ClearCache(APIView):
    """
    Utility endpoint to manually clear cache
    POST: /api/clear-cache/
    """
    
    def post(self, request, *args, **kwargs):
        try:
            cache.clear()
            print("🗑️  Cache cleared manually")
            return Response(
                {"message": "Cache cleared successfully"},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {"error": f"Failed to clear cache: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class HealthCheck(APIView):
    """
    Health check endpoint
    GET: /api/health/
    """
    
    def get(self, request, *args, **kwargs):
        global _ai_models_trained
        
        return Response({
            "status": "healthy",
            "ai_models_trained": _ai_models_trained,
            "cache_backend": cache.__class__.__name__,
            "timestamp": time.time(),
            "supported_days": [1, 7, 14, 30]
        }, status=status.HTTP_200_OK)