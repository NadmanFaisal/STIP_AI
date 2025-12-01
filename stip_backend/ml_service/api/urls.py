from django.urls import path
from .views import health_check, data_pipeline


urlpatterns = [
    path('health/', health_check, name='health_check'),
    path('admin/data-pipeline', data_pipeline, name='data_pipeline'),
]

