from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MLModelViewSet

router = DefaultRouter()
# All the routes will come from the ViewSet made in the models.py
router.register(r"models", MLModelViewSet, basename="mlmodel")

urlpatterns = [
    path("", include(router.urls)),
]
