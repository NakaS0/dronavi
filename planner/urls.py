from django.urls import path

from .views import DidAreaCheckAPIView, DirectionsAPIView, PlannerMapView

app_name = 'planner'

urlpatterns = [
    path('', PlannerMapView.as_view(), name='map'),
    path('api/directions/', DirectionsAPIView.as_view(), name='directions-api'),
    path('api/did-check/', DidAreaCheckAPIView.as_view(), name='did-check-api'),
]
