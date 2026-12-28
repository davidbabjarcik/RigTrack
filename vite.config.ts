/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Podpriečinok, z ktorého sa appka servíruje: „/“ na vlastnej doméne či NAS, „/RigTrack/“ na GitHub Pages.
const base = process.env.BASE_PATH || '/'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string }

/**
 * Content-Security-Policy do index.html (len pri builde – vývojový server potrebuje vlastné skripty a websocket).
 * Skripty iba z appky (a Cloudflare Turnstile na prihlásení), spojenia iba na Supabase a služby, ktoré appka volá (počasie, adresy, trasa).
 */
function securityHeaders(): Plugin {
  return {
    name: 'rigtrack-csp',
    apply: 'build',
    transformIndexHtml(html, context) {
      const env = loadEnv(context.server?.config.mode ?? 'production', process.cwd(), 'VITE_')
      const supabase = (process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL || 'https://*.supabase.co').replace(/\/$/, '')
      const realtime = supabase.replace(/^https:/, 'wss:')
      // Spojenie so Supabase sa nadviaže hneď pri načítaní stránky (rýchlejší prvý dotaz), len pri presnej adrese.
      const preconnect = supabase.includes('*') ? '' : `\n    <link rel="preconnect" href="${supabase}" crossorigin />`
      const policy = [
        "default-src 'self'",
        // Cloudflare Turnstile (overenie, že nie ste robot) pri prihlásení.
        "script-src 'self' https://challenges.cloudflare.com",
        // React <style> pri tlači a inline štýly komponentov.
        "style-src 'self' 'unsafe-inline'",
        // Dlaždice mapy OpenStreetMap (site plán akcie).
        `img-src 'self' data: blob: ${supabase} https://tile.openstreetmap.org`,
        "font-src 'self' data:",
        `connect-src 'self' ${supabase} ${realtime} https://api.open-meteo.com https://geocoding-api.open-meteo.com https://nominatim.openstreetmap.org https://router.project-osrm.org`,
        "worker-src 'self' blob:",
        "manifest-src 'self'",
        "media-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-src https://challenges.cloudflare.com",
      ].join('; ')
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${policy}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />${preconnect}`)
    },
  }
}

// Čítanie MAC zo štítku (tesseract.js) beží celé v prehliadači: worker, jadro a jazykové dáta servíruje appka sama
// z priečinka tesseract/ (nie z CDN). Stiahnu sa až pri prvom použití, do offline shellu nepatria.
const requireModule = createRequire(import.meta.url)
const TESSERACT_FILES: Record<string, string> = {
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'tesseract-core-lstm.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract-core-simd-lstm.wasm.js': 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-relaxedsimd-lstm.wasm.js': 'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
}
const tesseractFile = (name: string) => readFileSync(requireModule.resolve(TESSERACT_FILES[name]))

function tesseractAssets(): Plugin {
  return {
    name: 'rigtrack-tesseract',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const match = /\/tesseract\/([\w.-]+)$/.exec((request.url ?? '').split('?')[0])
        if (!match || !TESSERACT_FILES[match[1]]) return next()
        response.setHeader('Content-Type', match[1].endsWith('.gz') ? 'application/octet-stream' : 'text/javascript')
        response.end(tesseractFile(match[1]))
      })
    },
    generateBundle() {
      for (const name of Object.keys(TESSERACT_FILES)) this.emitFile({ type: 'asset', fileName: `tesseract/${name}`, source: tesseractFile(name) })
    },
  }
}

export default defineConfig({
  base,
  // Verzia z package.json, aby sa v aplikácii ukazovala tá istá ako pri vydaní.
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    // Verzia sa číta pri štarte; po zmene package.json sa vývojový server reštartuje, aby pätička nebola zastaraná.
    {
      name: 'restart-on-version-change',
      configureServer(server) {
        const file = fileURLToPath(new URL('./package.json', import.meta.url))
        // Na Windows môžu cesty prísť s opačnými lomkami.
        const same = (path: string) => path.replace(/\\/g, '/').toLowerCase() === file.replace(/\\/g, '/').toLowerCase()
        server.watcher.add(file)
        server.watcher.on('change', (changed) => {
          if (same(changed)) void server.restart()
        })
      },
    },
    react(),
    tailwindcss(),
    securityHeaders(),
    tesseractAssets(),
    VitePWA({
      // Novú verziu ponúkneme používateľovi, nikdy nereloadujeme uprostred formulára.
      registerType: 'prompt',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'RigTrack',
        short_name: 'RigTrack',
        description: 'Evidencia techniky, kufrov, výpožičiek, servisu a eventov.',
        lang: 'sk',
        start_url: base,
        scope: base,
        display: 'standalone',
        theme_color: '#141415',
        background_color: '#141415',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache iba statický shell. Žiadna runtime cache: odpovede Supabase
        // (firemné dáta, signed URL, dokumenty) sa do Cache Storage neukladajú.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Čítanie PDF sa sťahuje až pri importe faktúry; do offline shellu nepatrí.
        // Snímky úvodnej stránky do offline shellu nepatria.
        // Zoznam noviniek (veľký, mení sa pri každej verzii) sa stiahne až pri otvorení.
        globIgnores: ['**/pdf-*.js', 'home/**', '**/ChangelogPage-*.js', 'tesseract/**', '**/tesseract-*.js', '**/barcodeWorker-*.js'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        // Push upozornenia (public/push-sw.js): zobrazenie a otvorenie appky po ťuknutí.
        importScripts: ['push-sw.js'],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // Knižnice zvlášť od kódu appky: pri novej verzii RigTracku ich prehliadač nesťahuje znova.
        codeSplitting: {
          groups: [
            // Bez react-dom/server – ten potrebujú len PDF exporty (HF plán, synoptika) a stiahne sa až s nimi.
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/](?!server|cjs[\\/]react-dom-server)/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](@tanstack|zod|lucide-react)[\\/]/ },
            // Formuláre až pri otvorení formulára – úvodná obrazovka ich nepotrebuje.
            { name: 'forms', test: /node_modules[\\/](react-hook-form|@hookform)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Databáza so všetkými migráciami sa postaví raz (snímka), testy ju len načítajú.
    globalSetup: ['./supabase/tests/global-setup.ts'],
    // Izolované kontexty vo vláknach – rýchlejšie ako samostatné procesy s novým jsdom pre každý súbor.
    pool: 'vmThreads',
    // Databázové testy si v beforeAll stavajú celú schému zo všetkých migrácií;
    // pri paralelnom behu to pri predvolených 10 s občas nestihnú.
    hookTimeout: 60_000,
    testTimeout: 30_000,
    // Testy bežia vždy bez backendu, aj keď existuje .env.local.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
    // Edge funkcia send-push (Deno) importuje knižnice cez jsr:/npm:; v teste ich nahradia náhrady.
    alias: {
      'jsr:@supabase/supabase-js@2': fileURLToPath(new URL('./supabase/tests/stubs/supabase-js.ts', import.meta.url)),
      'npm:web-push@3.6.7': fileURLToPath(new URL('./supabase/tests/stubs/web-push.ts', import.meta.url)),
    },
  },
})
