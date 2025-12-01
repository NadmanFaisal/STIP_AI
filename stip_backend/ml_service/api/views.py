from django.shortcuts import render
from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework import status
from api.data.scripts.data_pipeline import run_full_pipeline

# Create your views here.
def health_check(request):
    return JsonResponse({
        "status": "ok",
        "service": "ml-service",
        "message": "ML Service is healthy and running!"
    }, status=200)

def data_pipeline(request):
    start = request.GET.get("start")
    end = request.GET.get("end")
    interval = int(request.GET.get("interval", 1))

    run_full_pipeline(start, end, interval)

    return JsonResponse({"status": "pipeline started"})