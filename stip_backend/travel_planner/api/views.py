"""
View Configuration:

A view is a python function (or class) that:
1. Receives the HTTP request
2. Does some logic:
    * Calls ResRobot API
    * Reads/writes to the database
    * processes data
3. Returns a response

"""

from django.shortcuts import render

# Create your views here.
def stop_search(request):
    pass

def trip_search(request):
    pass

