import { loadHeaderFooter, formatDate, qs, toISODate, loadInto, renderListWithTemplate, startCountdowns } from "./utils.mjs";
import { getApod, getUpcomingLaunches } from "./ExternalServices.mjs";
import { apodCardTemplate } from "./ApodView.mjs";
import { launchCardTemplate } from "./LaunchList.mjs";
import IssTracker from "./IssTracker.mjs";
loadHeaderFooter();


qs("#today").textContent = formatDate(toISODate(new Date()), {
  weekday: "long",
  month: "long",
  day: "numeric"
});


const apodBox = qs("#apod-card");
loadInto(apodBox, ()=> getApod(), (apod) => {
  apodBox.innerHTML = apodCardTemplate(apod);
}, "Loading today's picture...");


const launchBox = qs("#launch-cards");
loadInto(launchBox, getUpcomingLaunches, (launches) => {
  renderListWithTemplate(launchCardTemplate, launchBox, launches.slice(0,3));
  startCountdowns(launchBox);
}, "Loading launches...");


const tracker = new IssTracker({
  mapId: "iss-map",
  stats: qs("#iss-stats"),
  status: qs("#iss-status"),
  follow: qs("#iss-follow"),
});
tracker.init();