import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    license: true,
    rolldownOptions: { input: ['index.html', 'games/halfies/index.html', 'games/grid-duel/index.html', 'games/fishing/index.html'] }
  }
})
