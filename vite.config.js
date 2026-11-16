import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vite config: React plugin + Tailwind v4 plugin.
// `host: true` lets phones on the same Wi-Fi reach the dev server.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/artifacts/spirit-preview.json', '**/artifacts/spirit-preview.json.tmp'],
    },
    // Keep local test Auth/REST requests on the frontend origin. Embedded VS
    // Code browsers may block direct requests to a second loopback address.
    // This proxy exists only in the development server, never in dist/.
    proxy: {
      '/__preview': {
        target: 'http://127.0.0.1:54329',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/__preview/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (request) => request.removeHeader('origin'))
        },
      },
    },
  },
})
