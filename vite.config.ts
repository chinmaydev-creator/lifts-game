import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // `npm run build:live` must never publish a game that has no database.
  if (mode === 'live' && !loadEnv(mode, process.cwd()).VITE_FIREBASE_DATABASE_URL) {
    throw new Error('Add the Firebase settings to .env.live first. See .env.example.')
  }
  return {
    plugins: [react()],
    // Relative links, because GitHub Pages serves the game from a folder.
    base: './',
    build: {
      rolldownOptions: {
        output: {
          // Firebase and React change rarely, so phones can keep them cached.
          codeSplitting: {
            groups: [
              { name: 'firebase', test: /node_modules\/(@?firebase|idb)/ },
              { name: 'react', test: /node_modules\/(react|scheduler)/ },
            ],
          },
        },
      },
    },
  }
})
