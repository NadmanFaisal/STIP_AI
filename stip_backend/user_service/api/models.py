from django.db import models
from django.contrib.auth.models import User

# Favorite Route/Line stop model
class FavoriteRouteStop(models.Model):
    class Meta:
        db_table = "favorite_route_stop"

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    
    stop_id = models.IntegerField()
    stop_name = models.CharField(max_length=255)
    
    route_id = models.CharField(max_length=20)
    route_short_name = models.CharField(max_length=50)
    route_long_name = models.CharField(max_length=255, blank=True)
    
    direction_id = models.IntegerField()
    direction_name = models.CharField(max_length=255, blank=True)  # from trip_headsign
    
    window_start = models.TimeField()
    window_end = models.TimeField()
    days_of_week = models.JSONField(default=list)

# Favorite individual stop model
class FavoriteStop(models.Model):
    """
    Single stop favorite (from stop search).
    Uses ResRobot extId + human-friendly name.
    """

    class Meta:
        db_table = "favorite_stop"
        unique_together = ("user", "ext_id")

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    ext_id = models.CharField(max_length=50)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.user.username} – {self.name}"


# Favorite full trip seach model
class FavoriteTripSearch(models.Model):
    """
    Favorite full trip searches: origin stop → destination stop.
    """

    class Meta:
        db_table = "favorite_trip_search"
        unique_together = ("user", "origin_ext_id", "destination_ext_id")

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    origin_ext_id = models.CharField(max_length=50)
    origin_name = models.CharField(max_length=255)
    destination_ext_id = models.CharField(max_length=50)
    destination_name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.user.username} – {self.origin_name} → {self.destination_name}"