import { getLocalStorage, setLocalStorage } from './utils.mjs';

const NASA_KEY = import.meta.env.VITE_NASA_API_KEY || "DEMO_KEY";
const APOD_URL = "https://api.nasa.gov/planetary/apod";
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
    try{
        response = await fetch(url);
    }catch(e){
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

export function getApod(date) {
    const params = new URLSearchParams({ api_key: NASA_KEY, thumbs: true });
    if (date) params.set("date", date);
    return getJSON(`${APOD_URL}?${params.toString()}`, "NASA");
}


export function getApodRange(startDate, endDate) {
    const params = new URLSearchParams({ api_key: NASA_KEY, thumbs: true, start_date: startDate, end_date: endDate });
    return getJSON(`${APOD_URL}?${params.toString()}`, "NASA");
}



// --- ISS Location ---

export function getIssLocation(){
    return getJSON(ISS_URL, "the ISS location tracker");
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
    }catch(e){
        throw new ApiError("Failed to fetch upcoming launches.", 0, "Launch Library 2");
    }

}


export async function getLaunchById(id) {
    const cached = getLocalStorage(LAUNCH_CACHE_KEY);
    const hit = cached?.results.find((launch) => launch.id === id);
    if (hit) return hit;
    return getJSON(`${LL2_URL}/launches/${encodeURIComponent(id)}/`, "Launch Library");
}