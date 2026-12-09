import { syncFavoriteButtons } from "./Favorites.mjs";
import { escapeHTML, stripHTML, formatDate, loadInto } from "./utils.mjs";

import { getApod } from "./ExternalServices.mjs";

function getYouTubeEmbedUrl(apod) {
    const source = `${apod.url ?? ""} ${apod.explanation ?? ""} ${apod.basic_html ?? ""}`;
    const match = source.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export function apodPageUrl(apod) {
    return apod.permalink || `https://apod.nasa.gov/apod/ap${apod.date.slice(2).replaceAll("-", "")}.html`;
}

export function apodThumbnail(apod) {
    return apod.hdurl || apod.url;
}
function altText(apod) {
    return escapeHTML(apod.alt || apod.title);
}

export function apodMediaTemplate(apod) {
    const title = escapeHTML(apod.title);
    const url = escapeHTML(apod.url);
    const imgUrl = escapeHTML(apod.hdurl || apod.url)
    const videoUrl = getYouTubeEmbedUrl(apod)
    if (apod.media_type === "image") {
        return `<img class="apod-media" src="${imgUrl}" alt="${altText(apod)}">`;
    }
    if (apod.media_type === "video" && /\.mp4($|\?)/i.test(apod.url ?? "")) {
        return `<video class="apod-media" src="${url}" controls preload="metadata"></video>`;
    }
    if (apod.media_type === "video" && videoUrl) {
        return `
            <div class="apod-media apod-media--video">
                <iframe src="${videoUrl}" title="${title}" allow="fullscreen; picture-in-picture" loading="lazy"></iframe>
            </div>`;
    }
    return `
        <div class="apod-media apod-media--other">
        <p>This APOD can't be shown here.</p>
        <a href="${apodPageUrl(apod)}" target="_blank" rel="noopener">See it on NASA's site</a>
        </div>`;

}


function creditTemplate(apod) {
    const credit = stripHTML(apod.copyright ?? "").replace(/\s+/g, " ");
    return credit ? `<p class="apod-credit">Credit: ${escapeHTML(credit)}</p>` : "";
}

// Full view for the APOD page
export function apodDetailTemplate(apod) {
    const hdLink =
        apod.media_type === "image" && apod.hdurl
            ? `<a class="button button--ghost" href="${escapeHTML(apod.hdurl)}" target="_blank" rel="noopener">Open HD image</a>`
            : "";
    return `
    <article class="apod-detail">
        ${apodMediaTemplate(apod)}
        <div class="apod-text">
        <p class="eyebrow">${formatDate(apod.date)}</p>
        <h2>${escapeHTML(apod.title)}</h2>
        ${creditTemplate(apod)}
        <p>${escapeHTML(stripHTML(apod.explanation))}</p>
        <div class="actions">
            <button type="button" class="button" data-favorite="${apod.date}" aria-pressed="false">Save to favorites</button>
            ${hdLink}
        </div>
        </div>
    </article>`;
}

// Short card for Home
export function apodCardTemplate(apod) {
    const thumb = apodThumbnail(apod);
    const picture = thumb
        ? `<img class="apod-card-media" src="${escapeHTML(thumb)}" alt="${escapeHTML(apod.title)}">`
        : `<div class="apod-card-media" aria-hidden="true"></div>`;
    const badge = apod.media_type === "video" ? "Video of the Day" : "Astronomy Picture of the Day";
    return `
    ${picture}
    <div class="apod-card-body">
        <span class="badge">${badge}</span>
        <h2 id="apod-h">${escapeHTML(apod.title)}</h2>
        <p class="clamp-4">${escapeHTML(stripHTML(apod.explanation))}</p>
        ${creditTemplate(apod)}
        <div class="actions">
        <button type="button" class="button" data-favorite="${apod.date}" aria-pressed="false">Save to favorites</button>
        <a class="button button--ghost" href="/apod/">Browse archive</a>
        </div>
    </div>`;
}

export default class ApodView {
    constructor(container) {
        this.container = container;
        this.apod = null;

    }

    showDate(date) {
        return loadInto(this.container, () => getApod(date), (apod) => this.render(apod), "Loading the picture of the day...");
    }


    render(apod) {
        this.apod = apod;
        this.container.innerHTML = apodDetailTemplate(apod);
        syncFavoriteButtons(this.container);
    }
}
