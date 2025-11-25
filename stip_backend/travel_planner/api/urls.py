# Travel_planner/api/urls.py - url list
from django.urls import path
from . import views

urlpatterns = [
    path("stops/", views.stop_search, name="stop-search"),
    path("trips/", views.trip_search, name="trip-search"),
]