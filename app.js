const map = L.map("map", {
  zoomControl: false,
  minZoom: 2,
  maxZoom: 18,
  worldCopyJump: true,
}).setView([20.5937, 78.9629], 3);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
}).addTo(map);

const statusElement = document.querySelector("#status");
const statusText = statusElement.querySelector("span:last-child");
const latitudeElement = document.querySelector("#latitude");
const longitudeElement = document.querySelector("#longitude");
let marker = null;

function setStatus(text, isError = false) {
  statusText.textContent = text;
  statusElement.classList.toggle("error", isError);
}

function updateCoordinates(lat, lng) {
  latitudeElement.textContent = Number(lat).toFixed(4);
  longitudeElement.textContent = Number(lng).toFixed(4);
}

function showLocation(lat, lng, label) {
  if (marker) {
    map.removeLayer(marker);
  }

  marker = L.marker([lat, lng])
    .addTo(map)
    .bindPopup(label || "Selected location")
    .openPopup();

  map.flyTo([lat, lng], Math.max(map.getZoom(), 10), { duration: 1.2 });
  updateCoordinates(lat, lng);
  setStatus(label || "Location selected");
}

map.on("mousemove", (event) => updateCoordinates(event.latlng.lat, event.latlng.lng));

document.querySelector("#search-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const query = document.querySelector("#search-input").value.trim();
  if (!query) return;

  setStatus("Searching...");

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url, {
      headers: { "Accept-Language": navigator.language || "en" },
    });

    if (!response.ok) throw new Error("Search request failed");

    const results = await response.json();
    if (!results.length) {
      setStatus("No place found", true);
      return;
    }

    const place = results[0];
    showLocation(place.lat, place.lon, place.display_name);
  } catch (error) {
    setStatus("Unable to search right now", true);
  }
});

document.querySelector("#location-button").addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported", true);
    return;
  }

  setStatus("Finding your location...");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => showLocation(coords.latitude, coords.longitude, "Your location"),
    () => setStatus("Location permission denied", true),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
  );
});

document.querySelector("#zoom-in").addEventListener("click", () => map.zoomIn());
document.querySelector("#zoom-out").addEventListener("click", () => map.zoomOut());

setStatus("Map ready");
