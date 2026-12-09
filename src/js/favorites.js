// favorites.js – entry script for /favorites/
import { loadHeaderFooter, qs } from "./utils.mjs";
import {
  FAVORITES_KEY,
  favoriteCardTemplate,
  favoritesEmptyTemplate,
  getFavorites,
  removeFavorite,
} from "./Favorites.mjs";

loadHeaderFooter();

const grid = qs("#favorites-grid");
const count = qs("#favorites-count");
const sort = qs("#favorites-sort");

// Each sort is a compare function for Array.sort
const SORTS = {
  saved: (a, b) => b.savedAt - a.savedAt, // newest saved first
  date: (a, b) => b.date.localeCompare(a.date), // newest APOD first
  title: (a, b) => a.title.localeCompare(b.title), // A–Z, accents handled
};

function render() {
  const favorites = getFavorites().sort(SORTS[sort.value]);
  const n = favorites.length;
  count.textContent = `${n} ${n === 1 ? "picture" : "pictures"} · saved on this device`;
  sort.disabled = n < 2;
  grid.innerHTML = n ? favorites.map(favoriteCardTemplate).join("") : favoritesEmptyTemplate;
}

grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  removeFavorite(button.dataset.remove);
  render();
  count.focus(); // the card (and the focused button) is gone: keep focus on the page
});

sort.addEventListener("change", render);

// Saved or removed in another tab? Update this one too.
window.addEventListener("storage", (event) => {
  if (event.key === FAVORITES_KEY) render();
});

render();
