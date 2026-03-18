type LatLng = {
    lat: number;
    lng: number;
};

type MapConfig = {
    defaultZoom: number;
    directionsApiUrl: string;
    didCheckApiUrl: string;
};

type DidCheckResponse = {
    ok: boolean;
    is_did?: boolean;
    source?: string;
    properties?: Record<string, unknown>;
    error?: string;
};

type DirectionsResponse = {
    ok: boolean;
    status?: string;
    error?: string;
    error_message?: string;
    route_path?: LatLng[];
    routes: unknown[];
};

type LeafletLatLngBounds = unknown;

type LeafletMap = {
    setView: (coords: [number, number], zoom: number) => LeafletMap;
    on: (eventName: string, callback: () => void) => void;
    getCenter: () => LatLng;
    fitBounds: (bounds: LeafletLatLngBounds, options?: { padding?: [number, number] }) => void;
};

type LeafletMarker = {
    bindPopup: (content: string) => LeafletMarker;
    openPopup: () => LeafletMarker;
    setLatLng: (coords: LatLng) => void;
};

type LeafletPolyline = {
    addTo: (map: LeafletMap) => LeafletPolyline;
    remove: () => void;
};

type LeafletNamespace = {
    map: (target: string) => LeafletMap;
    tileLayer: (url: string, options: Record<string, unknown>) => { addTo: (map: LeafletMap) => void };
    marker: (coords: [number, number]) => { addTo: (map: LeafletMap) => LeafletMarker };
    polyline: (coords: [number, number][], options?: Record<string, unknown>) => LeafletPolyline;
    latLngBounds: (coords: [number, number][]) => LeafletLatLngBounds;
};

declare const L: LeafletNamespace;

function parseJsonScript<T>(elementId: string): T {
    const element = document.getElementById(elementId);
    if (!element?.textContent) {
        throw new Error(`Missing JSON script: ${elementId}`);
    }

    return JSON.parse(element.textContent) as T;
}

function getCsrfToken(): string {
    const tokenInput = document.querySelector<HTMLInputElement>("input[name='csrfmiddlewaretoken']");
    return tokenInput?.value ?? "";
}

function getResultBox(): HTMLDivElement {
    const element = document.getElementById("result");
    if (!(element instanceof HTMLDivElement)) {
        throw new Error("Result box not found.");
    }

    return element;
}

function toLeafletCoordinates(points: LatLng[]): [number, number][] {
    return points.map((point) => [point.lat, point.lng]);
}

async function postDirections(
    config: MapConfig,
    map: LeafletMap,
    resultBox: HTMLDivElement,
    routeLine: LeafletPolyline | null,
): Promise<LeafletPolyline | null> {
    const origin = (document.getElementById("origin") as HTMLInputElement).value.trim();
    const destination = (document.getElementById("destination") as HTMLInputElement).value.trim();
    const waypoints = (document.getElementById("waypoints") as HTMLTextAreaElement).value
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);

    resultBox.textContent = "Directions API を呼び出しています...";

    const response = await fetch(config.directionsApiUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCsrfToken(),
        },
        body: JSON.stringify({ origin, destination, waypoints }),
    });

    const data = (await response.json()) as DirectionsResponse;
    resultBox.textContent = JSON.stringify(data, null, 2);

    routeLine?.remove();

    const routePath = data.route_path ?? [];
    if (!response.ok || routePath.length === 0) {
        return null;
    }

    const coordinates = toLeafletCoordinates(routePath);
    const nextRouteLine = L.polyline(coordinates, {
        color: "#1f6f78",
        weight: 5,
        opacity: 0.88,
    }).addTo(map);

    map.fitBounds(L.latLngBounds(coordinates), {
        padding: [24, 24],
    });

    return nextRouteLine;
}

async function checkDidArea(config: MapConfig, map: LeafletMap, resultBox: HTMLDivElement): Promise<void> {
    const center = map.getCenter();
    resultBox.textContent = "DID 判定を実行しています...";

    const params = new URLSearchParams({
        lat: center.lat.toString(),
        lng: center.lng.toString(),
    });

    const response = await fetch(`${config.didCheckApiUrl}?${params.toString()}`);
    const data = (await response.json()) as DidCheckResponse;
    resultBox.textContent = JSON.stringify(data, null, 2);
}

function initializeMap(): void {
    const defaultCenter = parseJsonScript<LatLng>("default-center");
    const mapConfig = parseJsonScript<MapConfig>("map-config");
    const resultBox = getResultBox();

    const map = L.map("map").setView([defaultCenter.lat, defaultCenter.lng], mapConfig.defaultZoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const marker = L.marker([defaultCenter.lat, defaultCenter.lng]).addTo(map);
    marker.bindPopup("初期表示地点").openPopup();

    let routeLine: LeafletPolyline | null = null;

    map.on("moveend", () => {
        const center = map.getCenter();
        marker.setLatLng(center);
    });

    const routeForm = document.getElementById("route-form");
    routeForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        routeLine = await postDirections(mapConfig, map, resultBox, routeLine);
    });

    const didButton = document.getElementById("did-check");
    didButton?.addEventListener("click", async () => {
        await checkDidArea(mapConfig, map, resultBox);
    });
}

document.addEventListener("DOMContentLoaded", initializeMap);
