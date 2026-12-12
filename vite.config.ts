import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    license: true,
    rolldownOptions: {
      input: [
        "index.html",
        "games/echo/index.html",
        "games/halfies/index.html",
        "games/grid-duel/index.html",
        "games/fishing/index.html",
        "games/starlit/index.html",
        "games/reef/index.html",
        "games/picnic/index.html",
        "games/rooftop/index.html",
        "games/comet/index.html",
      ],
    },
  },
});
