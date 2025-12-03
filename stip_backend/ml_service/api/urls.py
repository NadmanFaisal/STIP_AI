from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MLModelViewSet, health_check, data_pipeline

router = DefaultRouter()
router.register(r"models", MLModelViewSet, basename="mlmodel")

urlpatterns = [
    path("health/", health_check, name="health_check"),
    path("data-pipeline", data_pipeline, name="data_pipeline"),
    path("", include(router.urls)),
]

