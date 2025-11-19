from django.shortcuts import render
from rest_framework.generics import CreateAPIView
from .serializers import RegisterSerializer
from django.contrib.auth.models import User

####   Cheat Sheet   #####
# CreateAPIView:    Create a new object (POST)
# ListAPIView:      List all objects in a queryset (GET)
# RetrieveAPIView:  Retrieve a single object by ID (GET)
# UpdateAPIView:	Update an existing object (PUT / PATCH)
# DestroyAPIView	Delete an object (DELETE)

class RegisterView(CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer