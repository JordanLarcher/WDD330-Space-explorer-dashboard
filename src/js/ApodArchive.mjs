// ApodArchive.mjs – grid of past APODs, 25 days per page
import { APOD_PER_PAGE, getApodPage } from "./ExternalServices.mjs";
import { apodThumbnail } from "./ApodView.mjs";
import { escapeHTML, formatDate, loadInto } from "./utils.mjs";

export default class ApodArchive {
    constructor(section, { onSelect }) {
        this.onSelect = onSelect; // called with the full APOD object of a clicked tile
        this.grid = section.querySelector("[data-grid]");
        this.range = section.querySelector("[data-range]");
        this.newer = section.querySelector('[data-action="newer"]');
        this.older = section.querySelector('[data-action="older"]');
        this.page = 1;
        this.items = [];
        this.selected = null;

        // One listener for the whole section (event delegation)
        section.addEventListener("click", (event) => this.handleClick(event));
    }

    showPage(page, selectedDate = this.selected) {
        this.page = page;
        this.selected = selectedDate;
        this.newer.disabled = page <= 1;
        this.older.disabled = true; // until we know this page is full
        return loadInto(this.grid, () => getApodPage(page), (items) => this.render(items), "Loading the archive…");
    }

    render(items) {
        this.items = items;
        if (items.length) {
            const newest = items[0].date;
            const oldest = items.at(-1).date;
            this.range.textContent = `${formatDate(oldest)} – ${formatDate(newest)}`;
        }
        // A full page means there are probably older days
        this.older.disabled = items.length < APOD_PER_PAGE;
        this.grid.innerHTML = items.map((apod) => this.tileTemplate(apod)).join("");
    }

    tileTemplate(apod) {
        const thumb = apodThumbnail(apod);
        const img = thumb ? `<img src="${escapeHTML(thumb)}" alt="" loading="lazy">` : "";
        const video = apod.media_type === "video" ? `<span class="badge">Video</span>` : "";
        return `
      <button type="button" class="archive-tile" data-date="${escapeHTML(apod.date)}"
              aria-pressed="${apod.date === this.selected}"
              aria-label="${escapeHTML(formatDate(apod.date))}: ${escapeHTML(apod.title)}">
        ${img}
        <span class="archive-day">${formatDate(apod.date, { month: "short", day: "numeric" })}</span>
        ${video}
      </button>`;
    }

    markSelected(date) {
        this.selected = date;
        this.grid.querySelectorAll("[data-date]").forEach((tile) => {
            tile.setAttribute("aria-pressed", String(tile.dataset.date === date));
        });
    }

    handleClick(event) {
        const button = event.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.action === "newer") this.showPage(this.page - 1);
        else if (button.dataset.action === "older") this.showPage(this.page + 1);
        else if (button.dataset.date) {
            const apod = this.items.find((item) => item.date === button.dataset.date);
            this.markSelected(apod.date);
            this.onSelect(apod);
        }
    }
}