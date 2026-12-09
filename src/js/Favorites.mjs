// Favorites.mjs – saved APODs, kept in localStorage on this device
import { escapeHTML, formatDate, getLocalStorage, setLocalStorage } from "./utils.mjs";

export const FAVORITES_KEY = "se-favorites";

export function getFavorites() {
  return getLocalStorage(FAVORITES_KEY, []);
}

function saveFavorites(list) {
  setLocalStorage(FAVORITES_KEY, list);
}

export function isFavorite(date) {
  return getFavorites().some((fav) => fav.date === date);
}

// Keep only what the Favorites page needs: a full APOD carries ~11 KB of HTML
function toFavorite(apod) {
  return {
    date: apod.date,
    title: apod.title,
    media_type: apod.media_type,
    thumb: apod.hdurl ?? null, // a still image, even on video days
    savedAt: Date.now(),
  };
}

// Add it if it's missing, remove it if it's there. Returns true when it is now saved.
export function toggleFavorite(apod) {
  const list = getFavorites();
  const saved = list.some((fav) => fav.date === apod.date);
  saveFavorites(saved ? list.filter((fav) => fav.date !== apod.date) : [...list, toFavorite(apod)]);
  return !saved;
}

export function removeFavorite(date) {
  saveFavorites(getFavorites().filter((fav) => fav.date !== date));
}

// Give every [data-favorite] button inside root its current state
export function syncFavoriteButtons(root = document) {
  root.querySelectorAll("[data-favorite]").forEach((button) => {
    button.setAttribute("aria-pressed", String(isFavorite(button.dataset.favorite)));
  });
}

// One listener per container. findApod(date) returns the full APOD for a button.
export function bindFavoriteButtons(root, findApod) {
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    const apod = findApod(button.dataset.favorite);
    if (!apod) return;
    toggleFavorite(apod);
    syncFavoriteButtons(root);
  });
}

export function favoriteCardTemplate(fav) {
  const media = fav.thumb
    ? `<img src="${escapeHTML(fav.thumb)}" alt="" loading="lazy">`
    : `<div class="favorite-placeholder" aria-hidden="true"></div>`;
  const video = fav.media_type === "video" ? `<span class="badge">Video</span>` : "";
  return `
    <article class="favorite-card">
      <div class="favorite-media">${media}${video}</div>
      <div class="favorite-body">
        <p class="eyebrow">${formatDate(fav.date)}</p>
        <h2>${escapeHTML(fav.title)}</h2>
        <div class="actions">
          <a class="button button--ghost" href="/apod/?date=${escapeHTML(fav.date)}">View</a>
          <button type="button" class="button button--ghost" data-remove="${escapeHTML(fav.date)}"
                  aria-label="Remove ${escapeHTML(fav.title)} from favorites">Remove</button>
        </div>
      </div>
    </article>`;
}

export const favoritesEmptyTemplate = `
  <div class="empty-state favorites-empty">
    <h2>No favorites yet</h2>
    <p>Tap the star on any Astronomy Picture of the Day to keep it here.</p>
    <a class="button" href="/apod/">Browse APOD</a>
  </div>`;
