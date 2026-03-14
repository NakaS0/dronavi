from django.conf import settings
from django.db import models


class TravelPlan(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='travel_plans',
        blank=True,
        null=True,
    )
    title = models.CharField(max_length=200)
    departure_name = models.CharField(max_length=255)
    departure_latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    departure_longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    destination_name = models.CharField(max_length=255)
    destination_latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    destination_longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    departure_date = models.DateField()
    return_date = models.DateField(blank=True, null=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['departure_date', 'id']

    def __str__(self) -> str:
        return self.title


class Waypoint(models.Model):
    travel_plan = models.ForeignKey(TravelPlan, on_delete=models.CASCADE, related_name='waypoints')
    name = models.CharField(max_length=255)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    visit_order = models.PositiveIntegerField(default=1)
    planned_arrival = models.DateTimeField(blank=True, null=True)
    memo = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['visit_order', 'id']

    def __str__(self) -> str:
        return f"{self.visit_order}. {self.name}"
