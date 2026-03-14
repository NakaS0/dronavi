from django.contrib import admin

from .models import TravelPlan, Waypoint


class WaypointInline(admin.TabularInline):
    model = Waypoint
    extra = 1


@admin.register(TravelPlan)
class TravelPlanAdmin(admin.ModelAdmin):
    list_display = ('title', 'departure_name', 'destination_name', 'departure_date', 'return_date')
    search_fields = ('title', 'departure_name', 'destination_name')
    inlines = [WaypointInline]

# Register your models here.
