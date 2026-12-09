// apod.js – entry script for /apod/
import { getParam, isISODate, loadHeaderFooter, loadInto, qs } from "./utils.mjs";
import { getApodByDate, getApodPage } from "./ExternalServices.mjs";
import ApodView from "./ApodView.mjs";
import ApodArchive from "./ApodArchive.mjs";
import { bindFavoriteButtons } from "./Favorites.mjs";

const FIRST_APOD = "1995-06-16";

loadHeaderFooter();

const view = new ApodView(qs("#apod"));
const picker = qs("#apod-date");
const archive = new ApodArchive(qs("#apod-archive"), { onSelect: showApod });
let latest; // newest APOD date, learned from page 1

// The Save button belongs to whatever APOD the view is showing
bindFavoriteButtons(view.container, () => view.apod);

// Show one APOD that we already have, and remember it in the URL
function showApod(apod) {
    view.render(apod);
    picker.value = apod.date;
    history.replaceState(null, "", `?date=${apod.date}`); // shareable URL, no reload
}

// Find a day we don't have yet, show it, and move the grid to its page
function openDate(date) {
    loadInto(view.container, () => getApodByDate(date, latest), ({ apod, page }) => {
        showApod(apod);
        archive.showPage(page, apod.date);
    }, "Loading that day's picture…");
}

function start(items) {
    latest = items[0].date;
    picker.min = FIRST_APOD;
    picker.max = latest;

    const requested = getParam("date");
    if (isISODate(requested) && requested >= FIRST_APOD && requested < latest) {
        openDate(requested);
    } else {
        showApod(items[0]);
        archive.showPage(1, latest);
    }
}

picker.addEventListener("change", () => {
    if (picker.value && latest) openDate(picker.value);
});

// Page 1 gives today's APOD, the newest date and the first archive page in one request
loadInto(view.container, () => getApodPage(1), start, "Loading the picture of the day…");