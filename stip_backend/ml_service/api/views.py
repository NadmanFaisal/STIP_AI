from django.shortcuts import render
from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework import status

# Create your views here.
def health_check(request):
    return JsonResponse({
        "status": "ok",
        "service": "user-service",
        "message": "User Service is healthy and running!"
    }, status=200)

