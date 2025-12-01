from django.shortcuts import render
from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework import status

# Create your views here.
def health_check(request):
    return JsonResponse({
        "status": "ok",
        "service": "ml-service",
        "message": "ML Service is healthy and running!"
    }, status=200)


def data_pipeline(request):
    return JsonResponse({"status": "ok", "message": "pipeline works"})