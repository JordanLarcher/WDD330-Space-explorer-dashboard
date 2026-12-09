import { escapeHTML } from "./utils.mjs";

export function launchSummary(launch) {
    return {
        id: launch.id,
        mission: launch.mission?.name ?? launch.name,
        agency: launch.launch_service_provider?.name ?? "Unknown provider",
        rocket: launch.rocket?.configuration?.name ?? "Rocket TBD",
        pad: launch.pad?.name ?? "Pad TBD",
        net: launch.net,
    };
}

export function launchCardTemplate(launch) {
    const launchObj = launchSummary(launch);
    const when = new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(launchObj.net));
    return `
    <a class="launch-card" href="/launches/?id=${encodeURIComponent(launchObj.id)}">
      <div class="launch-card-top">
        <span class="badge badge--muted">${escapeHTML(launchObj.agency)}</span>
        <span class="muted">${when}</span>
      </div>
      <h3>${escapeHTML(launchObj.mission)}</h3>
      <p class="muted">${escapeHTML(launchObj.rocket)} · ${escapeHTML(launchObj.pad)}</p>
      <p class="countdown" data-countdown="${escapeHTML(launchObj.net)}"></p>
    </a>`;
}
