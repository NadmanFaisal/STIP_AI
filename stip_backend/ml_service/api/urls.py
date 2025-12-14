from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    MLModelViewSet,
    health_check,
    data_pipeline,
    predict_trip,
    load_model
)

router = DefaultRouter()
router.register(r"models", MLModelViewSet, basename="mlmodel")

urlpatterns = [
    path("health/", health_check, name="health_check"),
    path("data-pipeline/", data_pipeline, name="data_pipeline"),
    path("predict/", predict_trip, name="predict_trip"),
    path("load-model/", load_model, name="load_model"),  
    path("", include(router.urls)),
]
