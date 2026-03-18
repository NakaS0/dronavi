"use strict";
function parseJsonScript(elementId) {
    const element = document.getElementById(elementId);
    if (!element?.textContent) {
        throw new Error(`Missing JSON script: ${elementId}`);
    }
    return JSON.parse(element.textContent);
}
function getCsrfToken() {
    const tokenInput = document.querySelector("input[name='csrfmiddlewaretoken']");
    return tokenInput?.value ?? "";
}
function getResultBox() {
    const element = document.getElementById("result");
    if (!(element instanceof HTMLDivElement)) {
        throw new Error("Result box not found.");
    }
    return element;
}
function toLeafletCoordinates(points) {
    return points.map((point) => [point.lat, point.lng]);
}
async function postDirections(config, map, resultBox, routeLine) {
    const origin = document.getElementById("origin").value.trim();
    const destination = document.getElementById("destination").value.trim();
    const waypoints = document.getElementById("waypoints").value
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
    const data = (await response.json());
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
async function checkDidArea(config, map, resultBox) {
    const center = map.getCenter();
    resultBox.textContent = "DID 判定を実行しています...";
    const params = new URLSearchParams({
        lat: center.lat.toString(),
        lng: center.lng.toString(),
    });
    const response = await fetch(`${config.didCheckApiUrl}?${params.toString()}`);
    const data = (await response.json());
    resultBox.textContent = JSON.stringify(data, null, 2);
}
function initializeMap() {
    const defaultCenter = parseJsonScript("default-center");
    const mapConfig = parseJsonScript("map-config");
    const resultBox = getResultBox();
    const map = L.map("map").setView([defaultCenter.lat, defaultCenter.lng], mapConfig.defaultZoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    const marker = L.marker([defaultCenter.lat, defaultCenter.lng]).addTo(map);
    marker.bindPopup("初期表示地点").openPopup();
    let routeLine = null;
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
