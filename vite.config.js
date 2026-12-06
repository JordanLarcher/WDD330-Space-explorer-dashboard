import { resolve } from "node:path";
import { defineConfig } from "vite";
const root = resolve(import.meta.dirname, "src");
export default defineConfig({
  root: "src/",
  envDir: import.meta.dirname, // read .env from the project root, not src/
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        main: resolve(root, "index.html"),
        apod: resolve(root, "apod/index.html"),
        iss: resolve(root, "iss/index.html"),
        launches: resolve(root, "launches/index.html"),
        launch: resolve(root, "launch/index.html"),
        favorites: resolve(root, "favorites/index.html"),
        settings: resolve(root, "settings/index.html"),
      },
    },
  },
  preview: {
    host: '0.0.0.0',                       // listen on all interfaces, not just localhost
    port: Number(process.env.PORT) || 4173, // Render provides PORT
    allowedHosts: ['wdd330-space-explorer-dashboard.onrender.com'],
  },
});