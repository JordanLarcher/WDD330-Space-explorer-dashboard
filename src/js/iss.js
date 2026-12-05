import { createMap } from "./IssTracker.mjs";
import L from "leaflet";


const map = createMap("iss-map");

L.marker([-34.6, -58.4]).addTo(map).bindPopup("Test marker");