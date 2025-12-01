from django.db import models
from django.contrib.auth.models import User

class FavoriteRouteStop(models.Model):

    class Meta:
        db_table = "favorite_route_stop"

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    
    stop_id = models.IntegerField()
    route_id = models.CharField(max_length=20)
    direction_id = models.IntegerField()
    
    window_start = models.TimeField()
    window_end = models.TimeField()
    
    # ["MON", "TUE", "WED"]
    days_of_week = models.JSONField(default=list)