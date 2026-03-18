import json
from functools import lru_cache
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from django.conf import settings


def decode_google_polyline(encoded: str) -> list[dict[str, float]]:
    coordinates: list[dict[str, float]] = []
    latitude = 0
    longitude = 0
    index = 0

    while index < len(encoded):
        shift = 0
        result = 0
        while True:
            byte = ord(encoded[index]) - 63
            index += 1
            result |= (byte & 0x1F) << shift
            shift += 5
            if byte < 0x20:
                break
        latitude += ~(result >> 1) if result & 1 else result >> 1

        shift = 0
        result = 0
        while True:
            byte = ord(encoded[index]) - 63
            index += 1
            result |= (byte & 0x1F) << shift
            shift += 5
            if byte < 0x20:
                break
        longitude += ~(result >> 1) if result & 1 else result >> 1

        coordinates.append(
            {
                "lat": latitude / 1e5,
                "lng": longitude / 1e5,
            }
        )

    return coordinates


def _is_point_in_ring(latitude: float, longitude: float, ring: list[list[float]]) -> bool:
    inside = False
    point_x = longitude
    point_y = latitude

    for index, current in enumerate(ring):
        next_point = ring[(index + 1) % len(ring)]
        current_x, current_y = current
        next_x, next_y = next_point

        intersects = ((current_y > point_y) != (next_y > point_y)) and (
            point_x < (next_x - current_x) * (point_y - current_y) / ((next_y - current_y) or 1e-12) + current_x
        )
        if intersects:
            inside = not inside

    return inside


def _is_point_in_polygon(latitude: float, longitude: float, polygon: list[list[list[float]]]) -> bool:
    if not polygon:
        return False

    outer_ring = polygon[0]
    if not _is_point_in_ring(latitude, longitude, outer_ring):
        return False

    for hole in polygon[1:]:
        if _is_point_in_ring(latitude, longitude, hole):
            return False

    return True


@lru_cache(maxsize=1)
def load_did_geojson(path: str | None = None) -> dict:
    geojson_path = Path(path or settings.DID_GEOJSON_PATH)
    if not geojson_path.exists():
        return {"type": "FeatureCollection", "features": []}

    return json.loads(geojson_path.read_text(encoding="utf-8"))


def check_did_area(latitude: float, longitude: float, geojson_path: str | None = None) -> dict:
    """
    GeoJSON ベースの DID 判定雛形。
    本番では公式データを定期更新し、PostGIS に取り込む構成が現実的です。
    """
    collection = load_did_geojson(geojson_path)

    for feature in collection.get("features", []):
        geometry = feature.get("geometry", {})
        geometry_type = geometry.get("type")
        coordinates = geometry.get("coordinates", [])

        if geometry_type == "Polygon" and _is_point_in_polygon(latitude, longitude, coordinates):
            return {
                "is_did": True,
                "source": "geojson",
                "properties": feature.get("properties", {}),
            }

        if geometry_type == "MultiPolygon":
            for polygon in coordinates:
                if _is_point_in_polygon(latitude, longitude, polygon):
                    return {
                        "is_did": True,
                        "source": "geojson",
                        "properties": feature.get("properties", {}),
                    }

    return {"is_did": False, "source": "geojson", "properties": {}}


def fetch_google_directions(
    *,
    origin: str,
    destination: str,
    waypoints: list[str] | None = None,
    api_key: str | None = None,
) -> dict:
    """
    Google Maps Directions API 連携雛形。
    フロントで扱いやすいよう、overview polyline を座標列に展開して返します。
    """
    resolved_api_key = api_key or settings.GOOGLE_MAPS_API_KEY
    if not resolved_api_key:
        return {
            "ok": False,
            "error": "GOOGLE_MAPS_API_KEY is not configured.",
            "routes": [],
            "route_path": [],
        }

    params = {
        "origin": origin,
        "destination": destination,
        "mode": "driving",
        "language": "ja",
        "key": resolved_api_key,
    }
    if waypoints:
        params["waypoints"] = "|".join(waypoints)

    url = f"https://maps.googleapis.com/maps/api/directions/json?{urlencode(params)}"
    request = Request(url, headers={"Accept": "application/json"})

    try:
        with urlopen(request, timeout=15) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError) as exc:
        return {"ok": False, "error": str(exc), "routes": [], "route_path": []}

    routes = payload.get("routes", [])
    primary_route = routes[0] if routes else {}
    overview_polyline = primary_route.get("overview_polyline", {}).get("points", "")

    return {
        "ok": payload.get("status") == "OK",
        "status": payload.get("status"),
        "error_message": payload.get("error_message", ""),
        "routes": routes,
        "route_path": decode_google_polyline(overview_polyline) if overview_polyline else [],
        "geocoded_waypoints": payload.get("geocoded_waypoints", []),
    }
