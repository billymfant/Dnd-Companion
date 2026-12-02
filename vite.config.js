import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dmHelperPlugin } from './server/dm/plugin.mjs'

// Vite config: React plugin + Tailwind v4 plugin.
// `host: true` lets phones on the same Wi-Fi reach the dev server.
export default defineConfig({
  plugins: [react(), tailwindcss(), dmHelperPlugin()],
  server: {
    host: true,
    port: 5173,
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/artifacts/spirit-preview.json', '**/artifacts/spirit-preview.json.tmp', '**/campaign-library/**'],
    },
    // Keep local test Auth/REST requests on the frontend origin. Embedded VS
    // Code browsers may block direct requests to a second loopback address.
    // This proxy exists only in the development server, never in dist/.
    proxy: {
      '/__preview': {
        target: 'http://127.0.0.1:54329',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/__preview/, ''),
        // `host: true` exposes this dev server to the Wi-Fi. The preview
        // backend trusts loopback callers, so only this computer may use the
        // proxy; other devices get a 404 instead of the local test login.
        bypass: (req) =>
          ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ? undefined : false,
        configure: (proxy) => {
          proxy.on('proxyReq', (request) => request.removeHeader('origin'))
        },
      },
    },
  },
})
