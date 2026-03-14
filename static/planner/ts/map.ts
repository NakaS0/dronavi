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
    routes: unknown[];
};

type LeafletMap = {
    setView: (coords: [number, number], zoom: number) => LeafletMap;
    on: (eventName: string, callback: () => void) => void;
    getCenter: () => LatLng;
};

type LeafletMarker = {
    bindPopup: (content: string) => LeafletMarker;
    openPopup: () => LeafletMarker;
    setLatLng: (coords: LatLng) => void;
};

type LeafletNamespace = {
    map: (target: string) => LeafletMap;
    tileLayer: (url: string, options: Record<string, unknown>) => { addTo: (map: LeafletMap) => void };
    marker: (coords: [number, number]) => { addTo: (map: LeafletMap) => LeafletMarker };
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

async function postDirections(config: MapConfig, resultBox: HTMLDivElement): Promise<void> {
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

    map.on("moveend", () => {
        const center = map.getCenter();
        marker.setLatLng(center);
    });

    const routeForm = document.getElementById("route-form");
    routeForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        await postDirections(mapConfig, resultBox);
    });

    const didButton = document.getElementById("did-check");
    didButton?.addEventListener("click", async () => {
        await checkDidArea(mapConfig, map, resultBox);
    });
}

document.addEventListener("DOMContentLoaded", initializeMap);
