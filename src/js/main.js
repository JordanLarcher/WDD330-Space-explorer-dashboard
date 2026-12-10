import { loadHeaderFooter, formatDate, qs, toISODate, loadInto, renderListWithTemplate, startCountdowns } from "./utils.mjs";
import { getApod, getUpcomingLaunches } from "./ExternalServices.mjs";
import { apodCardTemplate } from "./ApodView.mjs";
import { bindFavoriteButtons, syncFavoriteButtons } from "./Favorites.mjs";
import { launchCardTemplate } from "./LaunchList.mjs";
import IssTracker from "./IssTracker.mjs";
loadHeaderFooter();


qs("#today").textContent = formatDate(toISODate(new Date()), {
  weekday: "long",
  month: "long",
  day: "numeric"
});


const apodBox = qs("#apod-card");
let todayApod = null;
bindFavoriteButtons(apodBox, () => todayApod);
loadInto(apodBox, () => getApod(), (apod) => {
  todayApod = apod;
  apodBox.innerHTML = apodCardTemplate(apod);
  syncFavoriteButtons(apodBox);
}, "Loading today's picture...");


const launchBox = qs("#launch-cards");
loadInto(launchBox, getUpcomingLaunches, (launches) => {
  renderListWithTemplate(launchCardTemplate, launchBox, launches.slice(0,3));
  startCountdowns(launchBox);
}, "Loading launches...")

// ISS live tracker: map, trail and stats, updated every 5 s
const tracker = new IssTracker({
  mapId: "iss-map",
  stats: qs("#iss-stats"),
  status: qs("#iss-status"),
  follow: qs("#iss-follow"),
});
tracker.init();
