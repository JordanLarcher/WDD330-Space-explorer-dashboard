// launches.js – entry script for /launches/
import { getParam, loadHeaderFooter, loadInto, qs, startCountdowns } from "./utils.mjs";
import { getLaunchById, getUpcomingLaunches } from "./ExternalServices.mjs";
import LaunchList from "./LaunchList.mjs";
import LaunchDetails from "./LaunchDetails.mjs";

loadHeaderFooter();

const details = new LaunchDetails(qs("#launch-detail"));
const list = new LaunchList({
    list: qs("#launch-list"),
    search: qs("#launch-search"),
    pills: qs("#agency-pills"),
    onSelect: select,
});
const stacked = window.matchMedia("(max-width: 860px)"); // list above details

function select(launch, { fromClick = false } = {}) {
    list.select(launch.id);
    details.show(launch);
    startCountdowns(); // restart so the new panel's countdown fills in at once
    history.replaceState(null, "", `?id=${encodeURIComponent(launch.id)}`);
    // On a phone the panel is below the list: bring it into view after a tap
    if (fromClick && stacked.matches) {
        details.container.scrollIntoView({ block: "start" });
    }
}

loadInto(qs("#launch-list"), getUpcomingLaunches, (launches) => {
    list.setLaunches(launches);
    startCountdowns(); // one timer for the rows and the panel
    if (!launches.length) return;

    const wanted = getParam("id");
    const found = launches.find((l) => l.id === wanted);
    if (found || !wanted) {
        select(found ?? launches[0]);
    } else {
        // An id that isn't in the cached list (an old link): ask the API for it
        loadInto(details.container, () => getLaunchById(wanted), (launch) => {
            list.select(launch.id);
            details.show(launch);
        }, "Loading the launch…");
    }
}, "Loading launches…");