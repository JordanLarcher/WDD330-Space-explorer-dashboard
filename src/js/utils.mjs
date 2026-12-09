export function qs(selector, parent = document) {
    return parent.querySelector(selector);
}

export function escapeHTML(value = "") {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };
    return String(value).replace(/[&<>"']/g, char => map[char]);
}

export function stripHTML(html = "") {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return (doc.body.textContent || "").replace(/^Explanation:\s*/i, "").trim();
}


export function renderWithTemplate(html, parent, callback) {
    parent.innerHTML = html;
    if (callback) callback();
}

export function renderListWithTemplate(templateFn, parent, list, position = "afterbegin", clear = true) {
    if (clear) parent.innerHTML = "";
    parent.insertAdjacentHTML(position, list.map(templateFn).join(""));
}

// ---- Local Storage ----

export function getLocalStorage(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);
        return value !== null ? JSON.parse(value) : fallback;
    } catch{
        return fallback; // blocked storage or JSON parse error
    }
}

export function setLocalStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error("Error setting local storage item:", e);
    }
}


// --- URL Handling ---

export function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}


// ---- Header and Footer ----
async function loadTemplate(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Failed to load template: ${response.status}`);
    return await response.text();
}

function markCurrentPage() {
    const imHere = window.location.pathname;
    document.querySelectorAll("#main-header nav a").forEach((link) => {
        if (link.getAttribute("href") === imHere) link.setAttribute("aria-current", "page");
    })
}

// ---------- Theme (light / dark) ----------
// The inline script in each page's <head> sets data-theme before the page paints.
// This only wires the header button and remembers the choice.
const THEME_KEY = "se-theme";

export function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    setLocalStorage(THEME_KEY, theme);
    qs("#theme-toggle")?.setAttribute("aria-pressed", String(theme === "light"));
}

function initThemeToggle() {
    const button = qs("#theme-toggle");
    if (!button) return;
    button.setAttribute("aria-pressed", String(document.documentElement.dataset.theme === "light"));
    button.addEventListener("click", () => {
        setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
    });
}

export async function loadHeaderFooter() {
    const [header, footer] = await Promise.all([
        loadTemplate("/partials/header.html"),
        loadTemplate("/partials/footer.html")
    ]);
    renderWithTemplate(header, qs("#main-header"), () => {
        markCurrentPage();
        initThemeToggle();
    });
    renderWithTemplate(footer, qs("#main-footer"));
}


// ---------- Dates ----------
const pad = (n) => String(n).padStart(2, "0");

// Date object -> "2026-12-01" (local calendar day, not UTC)
export function toISODate(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// "2026-12-01" -> Date at local midnight (new Date("2026-12-01") would be UTC midnight)
export function parseISODate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
}

export function formatDate(iso, options = { dateStyle: "long" }) {
    return new Intl.DateTimeFormat(undefined, options).format(parseISODate(iso));
}

export function isISODate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// APOD changes day at midnight US Eastern time, not your local midnight
export function latestApodDate(now = new Date()) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}


export function timeUntil(target, now = Date.now()) {
    const ms = new Date(target).getTime() - now;
    const total = Math.max(0, Math.floor(ms / 1000));
    return {
        past: ms <= 0,
        days: Math.floor(total / 86400),
        hours: Math.floor(total / 3600) % 24,
        minutes: Math.floor(total / 60) % 60,
        seconds: total % 60
    };
}


export function formatCountdown(target, now = Date.now()) {
    const t = timeUntil(target, now);
    if (t.past) return "Liftoff time reached";
    return `T−${t.days}d ${pad(t.hours)}:${pad(t.minutes)}:${pad(t.seconds)}`;
}

// One shared timer per page updates every element with data-countdown="<ISO time>"
let countdownTimer;
export function startCountdowns(root = document) {
    clearInterval(countdownTimer);
    const tick = () => {
        const now = Date.now();
        root.querySelectorAll("[data-countdown]").forEach((el) => {
            el.textContent = formatCountdown(el.dataset.countdown, now);
        });
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
}

// --- Loading and error render states ----

export function showLoading(container, label = "Loading...") {
    container.setAttribute("aria-busy", "true");
    container.innerHTML =
        `
    <div class="skeleton" role="status">
        <span class="visually-hidden">${escapeHTML(label)}</span>
    </div>`;
}


export function showError(container, error, onRetry) {
    container.removeAttribute("aria-busy");
    const source = error.source ?? "the server";
    container.innerHTML =
        `
    <div class="error-state" role="alert">
        <h3>Couldn't reach ${escapeHTML(source)}</h3>
        <p>${escapeHTML(error.message)}</p>
        <button type="button" class="button">Try again</button>
    </div>`;

    container.querySelector(".button").addEventListener("click", onRetry);
}



// Loading -> fetch -> render -> error -> retry ... 

export async function loadInto(container, load, render, label) {
    showLoading(container, label);
    try {
        const data = await load();
        container.removeAttribute("aria-busy");
        render(data);
    } catch (e) {
        showError(container, e, () => loadInto(container, load, render, label));
    }
}

export function daysBetween(fromIso, toIso) {
    return Math.round((parseISODate(toIso) - parseISODate(fromIso)) / 86400000);
}