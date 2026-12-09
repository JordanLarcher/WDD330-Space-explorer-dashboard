import { escapeHTML } from "./utils.mjs";
export function agencyLabel(provider) {
    if (!provider) return "Unknown";
    return provider.name.length <= 16 ? provider.name : provider.abbrev || provider.name;
}
export function launchSummary(launch) {
    return {
        id: launch.id,
        mission: launch.mission?.name ?? launch.name,
        agency: launch.launch_service_provider?.name ?? "Unknown provider",
        agencyShort: agencyLabel(launch.launch_service_provider),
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

export function launchRowTemplate(launch, selectedId) {
    const l = launchSummary(launch);
    return `
    <button type="button" class="launch-row" data-id="${escapeHTML(l.id)}"
            aria-pressed="${l.id === selectedId}">
      <span class="launch-row-text">
        <span class="launch-row-name">${escapeHTML(l.mission)}</span>
        <span class="muted">${escapeHTML(l.agencyShort)} · ${escapeHTML(l.rocket)}</span>
      </span>
      <span class="launch-row-countdown" data-countdown="${escapeHTML(l.net)}" data-short></span>
    </button>`;
}


export default class LaunchList {
    constructor({ list, search, pills, onSelect }) {
        this.list = list; // where the rows go
        this.search = search; // the search <input>
        this.pills = pills; // where the agency buttons go
        this.onSelect = onSelect; // called with the full launch object
        this.launches = [];
        this.agency = "All";
        this.query = "";
        this.selectedId = null;

        search.addEventListener("input", () => {
            this.query = search.value.trim().toLowerCase();
            this.renderRows();
        });
        pills.addEventListener("click", (event) => {
            const pill = event.target.closest("button[data-agency]");
            if (!pill) return;
            this.agency = pill.dataset.agency;
            this.renderPills();
            this.renderRows();
        });
        list.addEventListener("click", (event) => {
            const row = event.target.closest("button[data-id]");
            if (!row) return;
            const launch = this.launches.find((l) => l.id === row.dataset.id);
            this.onSelect(launch, { fromClick: true });
        });
    }

    setLaunches(launches) {
        this.launches = launches;
        this.renderPills();
        this.renderRows();
    }

    // The pills come from the data: only agencies that actually have upcoming launches
    agencies() {
        const names = this.launches.map((l) => agencyLabel(l.launch_service_provider));
        return ["All", ...new Set(names)];
    }

    filtered() {
        return this.launches.filter((launch) => {
            const l = launchSummary(launch);
            const agencyOk = this.agency === "All" || l.agencyShort === this.agency;
            const text = `${l.mission} ${l.rocket} ${l.agency} ${l.pad}`.toLowerCase();
            return agencyOk && text.includes(this.query);
        });
    }

    renderPills() {
        this.pills.innerHTML = this.agencies()
            .map((name) => `<button type="button" class="pill" data-agency="${escapeHTML(name)}"
                aria-pressed="${name === this.agency}">${escapeHTML(name)}</button>`)
            .join("");
    }

    renderRows() {
        const shown = this.filtered();
        this.list.innerHTML = shown.length
            ? shown.map((launch) => launchRowTemplate(launch, this.selectedId)).join("")
            : `<p class="empty-state">No launches match these filters.</p>`;
    }

    select(id) {
        this.selectedId = id;
        this.list.querySelectorAll("[data-id]").forEach((row) => {
            row.setAttribute("aria-pressed", String(row.dataset.id === id));
        });
    }
}