from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MLModelViewSet
from .views import health_check


router = DefaultRouter()
# All the routes will come from the ViewSet made in the models.py
router.register(r"models", MLModelViewSet, basename="mlmodel")

urlpatterns = [
    path("", include(router.urls)),
    path('health/', health_check, name='health_check'),
]

