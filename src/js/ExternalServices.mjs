import { getLocalStorage, setLocalStorage, daysBetween } from './utils.mjs';

export const APOD_PER_PAGE = 25;
const APOD_URL = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
const ISS_URL = "https://api.wheretheiss.at/v1/satellites/25544";


const LL2_URL = import.meta.env.DEV
    ? "https://lldev.thespacedevs.com/2.3.0"
    : "https://ll.thespacedevs.com/2.3.0";


export class ApiError extends Error {
    constructor(message, status, source) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.source = source;
    }
}


async function getJSON(url, source) {
    let response;
    try {
        response = await fetch(url);
    } catch {
        throw new ApiError("Check your internet connection and try again.", 0, source);
    }


    if (!response.ok) {
        const message =
            response.status === 429
                ? "Too many requests. Please wait a few seconds and try again."
                : `The request failed with status ${response.status}. Please try again later.`;
        throw new ApiError(message, response.status, source);
    }

    return response.json();
}


// ---- NASA APOD ----
const apodPages = new Map();
export async function getApod() {
    const [latest] = await getJSON(`${APOD_URL}?per_page=1`, "NASA");
    return latest;
}

export async function getApodPage(page = 1) {
    if (apodPages.has(page)) return apodPages.get(page);
    const params = new URLSearchParams({ page, per_page: APOD_PER_PAGE });
    const items = await getJSON(`${APOD_URL}?${params}`, "NASA");
    apodPages.set(page, items);
    return items;
}

export async function getApodByDate(date, latestDate) {
    let page = Math.floor(daysBetween(date, latestDate) / APOD_PER_PAGE) + 1;
    for (let tries = 0; tries < 6 && page >= 1; tries += 1) {
        let items;
        try {
            items = await getApodPage(page);
        } catch (error) {
            if (error.status === 400 && page > 1) { page -= 1; continue; } // past the last page
            throw error;
        }
        const hit = items.find((apod) => apod.date === date);
        if (hit) return { apod: hit, page };
        if (!items.length) break;
        if (date > items[0].date) page -= 1; // the day is newer than this page
        else if (date < items.at(-1).date) page += 1; // the day is older than this page
        else break; // inside this page's range but missing: no APOD that day
    }
    throw new ApiError(`There is no APOD for ${date}. Try another day.`, 404, "the APOD archive");
}
// ---------- ISS (Where the ISS at? ~1 request/second allowed) ----------
export function getIssPosition() {
    return getJSON(ISS_URL, "the ISS tracker");
}

// Up to 10 past (or future) positions in one request; timestamps in Unix seconds
export function getIssPositions(timestamps) {
    return getJSON(`${ISS_URL}/positions?timestamps=${timestamps.join(",")}`, "the ISS tracker");
}

// Which country (if any) is below a point
export function getCoordinateInfo(latitude, longitude) {
    return getJSON(`https://api.wheretheiss.at/v1/coordinates/${latitude},${longitude}`, "the ISS tracker");
}

// ---------- Launch Library 2 (cached: ~15 requests/hour anonymous) ----------
const LAUNCH_CACHE_KEY = "se-launches";
const LAUNCH_CACHE_MS = 30 * 60 * 1000; // 30 minutes

export async function getUpcomingLaunches() {
    const cached = getLocalStorage(LAUNCH_CACHE_KEY);
    if (cached && (Date.now() - cached.savedAt < LAUNCH_CACHE_MS)) return cached.results;

    try {
        const data = await getJSON(`${LL2_URL}/launches/upcoming/?limit=20&ordering=net`, "Launch Library");
        setLocalStorage(LAUNCH_CACHE_KEY, { savedAt: Date.now(), results: data.results });
        return data.results;
    } catch (error) {
        if (cached) return cached.results;
        throw error;
    }

}


export async function getLaunchById(id) {
    const cached = getLocalStorage(LAUNCH_CACHE_KEY);
    const hit = cached?.results.find((launch) => launch.id === id);
    if (hit) return hit;
    return getJSON(`${LL2_URL}/launches/${encodeURIComponent(id)}/`, "Launch Library");
}

