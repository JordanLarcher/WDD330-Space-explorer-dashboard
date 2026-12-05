import { loadHeaderFooter } from "./utils.mjs";
loadHeaderFooter();

const key = import.meta.env.VITE_NASA_API_KEY;
console.log(key);

const response = await fetch(
  `https://api.nasa.gov/planetary/apod?api_key=${key}&thumbs=true`
);

if (!response.ok){
    throw new Error(`HTTP error! status: ${response.status}`);
}

const apod = await response.json();
console.log(apod.title, apod.media_type);
