import { cpSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, resolve, sep } from 'node:path';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const racine = import.meta.dirname;

// GitHub Pages sert le site sous /<nom-du-depot>/ : le workflow fournit BASE_PATH.
const base = process.env.BASE_PATH ?? '/veille/';

/**
 * /data et /config appartiennent à la tâche planifiée : le build les copie tels
 * quels dans le site publié et n'y écrit jamais.
 */
function donneesDuDepot(): Plugin {
  const dossiers = ['data', 'config'];
  let sortie = '';
  return {
    name: 'veille-donnees',
    configResolved(config) {
      sortie = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const chemin = decodeURIComponent((req.url ?? '').split('?')[0] ?? '');
        const relatif = normalize(chemin.startsWith(base) ? chemin.slice(base.length) : chemin.slice(1));
        const fichier = join(racine, relatif);
        if (!dossiers.some((d) => fichier.startsWith(join(racine, d) + sep))) {
          next();
          return;
        }
        if (!existsSync(fichier) || !statSync(fichier).isFile()) {
          res.statusCode = 404;
          res.end();
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        createReadStream(fichier).pipe(res);
      });
    },
    closeBundle() {
      for (const d of dossiers) {
        if (existsSync(join(racine, d))) cpSync(join(racine, d), join(sortie, d), { recursive: true });
      }
    },
  };
}

/** Écrans de démarrage iOS : une image par taille d'iPhone et par thème. */
function ecransDeDemarrage(): Plugin {
  const tailles = JSON.parse(readFileSync(join(racine, 'scripts/ecrans-demarrage.json'), 'utf8')) as {
    l: number;
    h: number;
    r: number;
  }[];
  return {
    name: 'veille-demarrage',
    transformIndexHtml: () =>
      tailles.flatMap(({ l, h, r }) =>
        (['clair', 'sombre'] as const).map((theme): HtmlTagDescriptor => ({
          tag: 'link',
          injectTo: 'head',
          attrs: {
            rel: 'apple-touch-startup-image',
            href: `${base}demarrage/${l}x${h}@${r}-${theme}.png`,
            media: `(device-width: ${l}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait) and (prefers-color-scheme: ${theme === 'clair' ? 'light' : 'dark'})`,
          },
        })),
      ),
  };
}

/**
 * En production : préchargement des polices, et politique de sécurité stricte.
 * Le jeton GitHub vit dans l'app : aucun script tiers ne doit pouvoir s'y exécuter,
 * et seules api.github.com et l'app elle-même peuvent être contactées.
 */
function enTeteDeProduction(): Plugin {
  return {
    name: 'veille-entete',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }): HtmlTagDescriptor[] {
        const polices = Object.keys(bundle ?? {}).filter((f) => f.endsWith('.woff2'));
        return [
          {
            tag: 'meta',
            injectTo: 'head-prepend',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content:
                "default-src 'self'; connect-src 'self' https://api.github.com; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
            },
          },
          ...polices.map((f): HtmlTagDescriptor => ({
            tag: 'link',
            injectTo: 'head-prepend',
            attrs: { rel: 'preload', href: base + f, as: 'font', type: 'font/woff2', crossorigin: '' },
          })),
        ];
      },
    },
  };
}

export default defineConfig({
  base,
  plugins: [
    donneesDuDepot(),
    ecransDeDemarrage(),
    enTeteDeProduction(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['apparence.js', 'icones/*'],
      manifest: {
        id: base,
        name: 'Veille',
        short_name: 'Veille',
        description: 'Ma veille d’actualités du matin : EPR2, IA et tech.',
        lang: 'fr',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0E0E0E',
        background_color: '#0E0E0E',
        categories: ['news'],
        icons: [
          { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icones/icone-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icones/icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Archives', url: `${base}#/archives` },
          { name: 'Favoris', url: `${base}#/favoris` },
        ],
      },
      workbox: {
        // App shell : en cache d'abord. Les écrans de démarrage sont lus par iOS à l'installation seulement.
        globPatterns: ['**/*.{js,css,html,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/\/(data|config)\//],
        runtimeCaching: [
          {
            // Rafraîchissement demandé par l'app (cache: 'reload') : réseau obligatoire,
            // pour ne jamais annoncer « à jour » une veille sortie du cache.
            urlPattern: ({ url, request, sameOrigin }) =>
              sameOrigin && /\/(data|config)\//.test(url.pathname) && request.cache === 'reload',
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/data\//.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'veille-donnees', expiration: { maxEntries: 120 }, cacheableResponse: { statuses: [200] } },
          },
        ],
        // Notifications push (plus tard) : ajouter ici importScripts: ['push.js']. Voir README.
      },
    }),
  ],
  build: { target: 'es2022', cssTarget: ['safari17.5', 'chrome123'], assetsInlineLimit: 0 },
});
