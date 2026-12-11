import { defineConfig, devices } from '@playwright/test';
import { genererCles } from './scripts/notifications.mjs';

// Clés jetables, transmises aux tests par l'environnement.
process.env.CLES_DE_TEST ??= JSON.stringify(genererCles());
const { publique } = JSON.parse(process.env.CLES_DE_TEST) as { publique: string };

// Par défaut : Chrome installé. MOTEUR=webkit npm test : le moteur de Safari (npx playwright install webkit).
const webkit = process.env.MOTEUR === 'webkit';
const iphone = {
  ...devices['iPhone 15'],
  defaultBrowserType: webkit ? ('webkit' as const) : ('chromium' as const),
  viewport: { width: 393, height: 852 },
};
const pixel = { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } }; // gabarit du Pixel 8
const url = 'http://localhost:4173/veille/';

const surIphone = [
  { name: 'iphone-15-clair', use: { ...iphone, colorScheme: 'light' as const } },
  { name: 'iphone-15-sombre', use: { ...iphone, colorScheme: 'dark' as const } },
];
const surPixel = [
  { name: 'pixel-8-clair', use: { ...pixel, colorScheme: 'light' as const } },
  { name: 'pixel-8-sombre', use: { ...pixel, colorScheme: 'dark' as const } },
];

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 3,
  timeout: 60_000,
  reporter: 'list',
  outputDir: 'captures/resultats',
  use: {
    baseURL: url,
    ...(webkit ? {} : { channel: 'chrome' }),
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    serviceWorkers: 'block',
  },
  projects: webkit ? surIphone : [...surIphone, ...surPixel],
  webServer: { command: 'npm run build && npm run preview', url, reuseExistingServer: false, timeout: 60_000, env: { VITE_NOTIFICATIONS: publique } },
});
