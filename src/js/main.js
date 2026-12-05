import { loadHeaderFooter, formatDate, qs, toISODate } from "./utils.mjs";
import { getApod } from "./ExternalServices.mjs";
import { apodCardTemplate } from "./ApodView.mjs";

loadHeaderFooter();


qs("#today").textContent = formatDate(toISODate(new Date()), {
  weekday: "long",
  month: "long",
  day: "numeric"
});


const apodBox = qs("#apod-card");
getApod.then((apod) => {
  apodBox.innerHTML = apodCardTemplate(apod);
});