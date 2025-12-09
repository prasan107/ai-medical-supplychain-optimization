# backend/urls.py

from django.contrib import admin
from django.urls import path, include
from django.http import HttpResponse

def home(request):
    return HttpResponse("Welcome to Hospital Supply Chain AI!")

urlpatterns = [
    path('', home, name='home'),
    path('admin/', admin.site.urls),

    # Mount the supplychain app at /api/
    path('api/', include('supplychain.urls')),
]
