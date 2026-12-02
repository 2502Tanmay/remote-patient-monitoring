import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // One origin for the whole app: the browser calls /api and /ws on the Vite
    // server and Vite forwards them to Spring on 8080. This removes the CORS
    // and wrong-host (127.0.0.1 vs localhost) failures entirely.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    // Pages are imported lazily in App.jsx, so rolldown splits each screen (and
    // the libraries only it uses, e.g. recharts) into its own chunk. Loading
    // the login screen no longer downloads the dashboards or the chart code.
    rolldownOptions: {
      output: {
        // Keep the framework runtime in one long-lived chunk so app updates
        // don't invalidate it in the browser cache.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react-router') || id.includes('@remix-run')) return 'router';
          if (id.includes('react-dom') || id.includes('react/')) return 'react';
          return undefined;
        },
      },
    },
  },
})
