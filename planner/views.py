import json

from django.conf import settings
from django.http import JsonResponse
from django.views import View
from django.views.generic import TemplateView

from .services import check_did_area, fetch_google_directions


class PlannerMapView(TemplateView):
    template_name = 'planner/map.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(
            {
                'default_center': {'lat': 35.681236, 'lng': 139.767125},
                'map_config': {
                    'defaultZoom': 10,
                    'directionsApiUrl': '/api/directions/',
                    'didCheckApiUrl': '/api/did-check/',
                },
                'google_maps_api_key': settings.GOOGLE_MAPS_API_KEY,
            }
        )
        return context


class DirectionsAPIView(View):
    def post(self, request, *args, **kwargs):
        try:
            payload = json.loads(request.body.decode('utf-8'))
        except json.JSONDecodeError:
            return JsonResponse({'ok': False, 'error': 'Invalid JSON payload.'}, status=400)

        origin = payload.get('origin', '').strip()
        destination = payload.get('destination', '').strip()
        waypoints = [item.strip() for item in payload.get('waypoints', []) if str(item).strip()]

        if not origin or not destination:
            return JsonResponse(
                {'ok': False, 'error': 'origin and destination are required.'},
                status=400,
            )

        result = fetch_google_directions(
            origin=origin,
            destination=destination,
            waypoints=waypoints,
        )
        status_code = 200 if result.get('ok') else 502
        return JsonResponse(result, status=status_code)


class DidAreaCheckAPIView(View):
    def get(self, request, *args, **kwargs):
        try:
            latitude = float(request.GET['lat'])
            longitude = float(request.GET['lng'])
        except (KeyError, TypeError, ValueError):
            return JsonResponse(
                {'ok': False, 'error': 'lat and lng query parameters are required.'},
                status=400,
            )

        result = check_did_area(latitude=latitude, longitude=longitude)
        return JsonResponse({'ok': True, **result})
