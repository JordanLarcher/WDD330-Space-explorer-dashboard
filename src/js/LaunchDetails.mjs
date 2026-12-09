import { escapeHTML } from "./utils.mjs";
import { agencyLabel } from "./LaunchList.mjs";
import L from "leaflet";
import { createMap } from "./IssTracker.mjs";
// Times we can show to the minute; anything coarser ("Day", "Month") is approximate
const EXACT = ["Second", "Minute", "Hour"];

export function formatLaunchTime(launch, utc) {
    const exact = EXACT.includes(launch.net_precision?.name ?? "Minute");
    const options = exact
        ? {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZoneName: "short",
        }
        : { month: "long", day: "numeric", year: "numeric" };
    if (utc) options.timeZone = "UTC";
    const text = new Intl.DateTimeFormat(undefined, options).format(
        new Date(launch.net),
    );
    return exact ? text : `No earlier than ${text} (time TBD)`;
}

// Launch Library 2.3.0 sends image as an object; older versions sent a string
function imageOf(launch) {
    if (typeof launch.image === "string")
        return { url: launch.image, alt: launch.name };
    if (launch.image?.image_url)
        return {
            url: launch.image.image_url,
            alt: launch.image.name || launch.name,
        };
    return null;
}

// Webcast links live under the launch or its mission, depending on the API mode
function webcastOf(launch) {
    const videos = launch.vid_urls ?? launch.mission?.vid_urls ?? [];
    return videos[0]?.url ?? null;
}

function statusClass(status) {
    if (status?.abbrev === "Go") return "badge--go";
    if (["TBD", "TBC", "Hold"].includes(status?.abbrev)) return "badge--warn";
    return "badge--muted";
}

export function launchDetailTemplate(launch, utc) {
    const image = imageOf(launch);
    const webcast = webcastOf(launch);
    const pad = launch.pad;
    const fact = (label, value) =>
        `<div class="fact"><dt class="muted">${label}</dt><dd>${escapeHTML(value)}</dd></div>`;

    return `
    ${image ? `<img class="launch-image" src="${escapeHTML(image.url)}" alt="${escapeHTML(image.alt)}">` : ""}
    <div class="launch-detail-body">
      <div class="actions">
        <span class="badge">${escapeHTML(agencyLabel(launch.launch_service_provider))}</span>
        <span class="badge ${statusClass(launch.status)}">${escapeHTML(launch.status?.name ?? "Status unknown")}</span>
        ${launch.webcast_live ? `<span class="badge badge--go">Live now</span>` : ""}
      </div>
      <h2 id="detail-h">${escapeHTML(launch.mission?.name ?? launch.name)}</h2>
      <p class="countdown countdown--big" data-countdown="${escapeHTML(launch.net)}"></p>

      <div class="segmented" role="group" aria-label="Time zone">
        <button type="button" data-zone="local" aria-pressed="${!utc}">Local</button>
        <button type="button" data-zone="utc" aria-pressed="${utc}">UTC</button>
      </div>

      <dl class="facts">
        <div class="fact"><dt class="muted">Launch window</dt><dd data-window>${escapeHTML(formatLaunchTime(launch, utc))}</dd></div>
        ${fact("Rocket", launch.rocket?.configuration?.full_name ?? launch.rocket?.configuration?.name ?? "TBD")}
        ${fact("Pad", pad ? `${pad.name}, ${pad.location?.name ?? ""}` : "TBD")}
        ${fact("Orbit", launch.mission?.orbit?.name ?? "TBD")}
      </dl>

      <p>${escapeHTML(launch.mission?.description ?? "No mission description yet.")}</p>

      ${pad?.latitude != null ? `<div id="pad-map" class="pad-map" role="region" aria-label="Map of the launch pad"></div>` : ""}

      ${webcast ? `<a class="button" href="${escapeHTML(webcast)}" target="_blank" rel="noopener">Watch webcast</a>` : ""}
    </div>`;
}

export default class LaunchDetails {
    constructor(container, { utc = false } = {}) {
        this.container = container;
        this.utc = utc;
        this.launch = null;
        this.padMap = null;
    }

    show(launch) {
        this.launch = launch;
        // The old map lives inside the HTML we're about to replace: remove it first
        if (this.padMap) {
            this.padMap.remove();
            this.padMap = null;
            this.container.addEventListener("click", (event) => {
                const button = event.target.closest("button[data-zone]");
                if (!button || !this.launch) return;
                this.utc = button.dataset.zone === "utc";
                this.container.querySelectorAll("[data-zone]").forEach((b) => {
                    b.setAttribute("aria-pressed", String((b.dataset.zone === "utc") === this.utc));
                });
                this.container.querySelector("[data-window]").textContent = formatLaunchTime(this.launch, this.utc);
            });
        }
        this.container.innerHTML = launchDetailTemplate(launch, this.utc);

        const pad = launch.pad;
        if (pad?.latitude != null) {
            this.padMap = createMap("pad-map");
            this.padMap.setView([pad.latitude, pad.longitude], 10);
            L.marker([pad.latitude, pad.longitude], { keyboard: false }).addTo(this.padMap);
        }
    }
}
