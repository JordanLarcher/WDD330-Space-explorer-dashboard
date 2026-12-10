// IssTracker.mjs – live ISS map, trail and stats on the Home page
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { getCoordinateInfo, getIssPosition, getIssPositions } from "./ExternalServices.mjs";
import { escapeHTML, loadInto } from "./utils.mjs";

// Default pin images (used later by the launch-pad map), fixed for Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

const POLL_MS = 5000; // one position every 5 seconds
const TRAIL_MAX = 360; // keep 30 minutes of trail (360 × 5 s)
const REGION_EVERY = 6; // look up "Over" on every 6th update (every 30 s)

export function createMap(elementId) {
  const map = L.map(elementId, { center: [0, 0], zoom: 2, worldCopyJump: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  return map;
}

// An orange dot drawn with HTML/CSS instead of an image (colour comes from the CSS)
const issIcon = L.divIcon({
  className: "iss-marker",
  html: '<span class="iss-dot"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14], // the centre of the icon sits on the position
});

// The trail uses the theme's accent colour, read from the CSS custom property
const accentColor = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();

const number = (value, digits) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(value);

// "AR" -> "Argentina"; anything else (the API's ocean answer) -> "Open ocean"
export function regionName(countryCode) {
  if (!/^[A-Z]{2}$/.test(countryCode ?? "")) return "Open ocean";
  try {
    return new Intl.DisplayNames(undefined, { type: "region" }).of(countryCode);
  } catch {
    return countryCode;
  }
}

export function issStatsTemplate(pos, region = "…") {
  const stats = [
    ["Latitude", `${number(pos.latitude, 2)}°`],
    ["Longitude", `${number(pos.longitude, 2)}°`],
    ["Altitude", `${number(pos.altitude, 0)} km`],
    ["Velocity", `${number(pos.velocity, 0)} km/h`],
    ["Visibility", pos.visibility === "daylight" ? "Daylight" : "Eclipsed"],
  ];
  const cells = stats.map(
    ([label, value]) => `<div class="stat"><p class="muted">${label}</p><p class="stat-value">${value}</p></div>`,
  );
  cells.push(
    `<div class="stat"><p class="muted">Over</p><p class="stat-value" data-region>${escapeHTML(region)}</p></div>`,
  );
  return cells.join("");
}

// Split [lat, lon] points where they jump across the 180° line,
// so the trail doesn't draw a line across the whole map
export function splitAtDateLine(points) {
  const segments = [];
  let current = [];
  for (const point of points) {
    const previous = current.at(-1);
    if (previous && Math.abs(point[1] - previous[1]) > 180) {
      segments.push(current);
      current = [];
    }
    current.push(point);
  }
  if (current.length) segments.push(current);
  return segments;
}

export default class IssTracker {
  constructor({ mapId, stats, status, follow }) {
    this.map = createMap(mapId);
    this.stats = stats; // element for the six stat boxes
    this.status = status; // the "Live" badge
    this.follow = follow; // the "Follow ISS" checkbox
    this.marker = null;
    this.points = [];
    this.trail = L.polyline([], {
      color: accentColor(),
      weight: 2,
      opacity: 0.7,
      dashArray: "4 6",
      interactive: false,
    }).addTo(this.map);
    this.timer = null;
    this.updates = 0;
    this.region = "…";

    // Recolour the trail when the light/dark theme changes
    new MutationObserver(() => this.trail.setStyle({ color: accentColor() })).observe(
      document.documentElement,
      { attributes: true, attributeFilter: ["data-theme"] },
    );

    follow.addEventListener("change", () => {
      if (follow.checked && this.marker) this.map.panTo(this.marker.getLatLng());
    });
    // Dragging the map means "let me look around": stop following
    this.map.on("dragstart", () => {
      follow.checked = false;
    });
    // Don't poll while the tab is hidden; catch up when it's visible again
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.stop();
      else {
        this.update();
        this.start();
      }
    });
  }

  async init() {
    await loadInto(this.stats, getIssPosition, (pos) => this.show(pos, true), "Finding the ISS…");
    this.loadPastTrack(); // not awaited: the trail fills in when it arrives
    this.start();
  }

  start() {
    if (this.timer) return; // already running
    this.timer = setInterval(() => this.update(), POLL_MS);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  async update() {
    try {
      this.show(await getIssPosition());
      this.setStatus("live");
    } catch (error) {
      console.warn(error); // keep the last position on screen and try again in 5 s
      this.setStatus("reconnecting");
    }
  }

  show(pos, first = false) {
    const latLng = [pos.latitude, pos.longitude];

    if (this.marker) this.marker.setLatLng(latLng); // move it, don't redraw the map
    else this.marker = L.marker(latLng, { icon: issIcon, keyboard: false }).addTo(this.map);

    this.addTrailPoint(latLng);
    if (first) this.map.setView(latLng, 3);
    else if (this.follow.checked) this.map.panTo(latLng);

    this.stats.innerHTML = issStatsTemplate(pos, this.region);
    if (this.updates % REGION_EVERY === 0) this.lookUpRegion(pos);
    this.updates += 1;
  }

  addTrailPoint(latLng) {
    this.points.push(latLng);
    if (this.points.length > TRAIL_MAX) this.points.shift();
    this.trail.setLatLngs(splitAtDateLine(this.points));
  }

  async loadPastTrack() {
    const now = Math.floor(Date.now() / 1000);
    // 10 timestamps, one every 5 minutes, covering the last 50 minutes
    const stamps = Array.from({ length: 10 }, (_, i) => now - (10 - i) * 300);
    try {
      const past = await getIssPositions(stamps);
      const pastPoints = past.map((p) => [p.latitude, p.longitude]);
      this.points = [...pastPoints, ...this.points].slice(-TRAIL_MAX);
      this.trail.setLatLngs(splitAtDateLine(this.points));
    } catch (error) {
      console.warn(error); // no past track: the trail starts from now instead
    }
  }

  async lookUpRegion(pos) {
    try {
      const info = await getCoordinateInfo(pos.latitude.toFixed(3), pos.longitude.toFixed(3));
      this.region = regionName(info.country_code);
    } catch {
      this.region = "—";
    }
    const cell = this.stats.querySelector("[data-region]");
    if (cell) cell.textContent = this.region;
  }

  setStatus(state) {
    this.status.dataset.state = state;
    this.status.textContent =
      state === "live" ? "Live · updates every 5 s" : "Reconnecting…";
  }
}
