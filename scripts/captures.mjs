/**
 * Captures d'écran, clair et sombre, en émulation iPhone 15 (app installée) et Pixel 8.
 *   npm run captures [url]     (défaut : http://localhost:5173/veille/)
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';

const url = process.argv[2] ?? 'http://localhost:5173/veille/';
mkdirSync('captures', { recursive: true });
const navigateur = await chromium.launch({ channel: 'chrome' });

const appareils = {
  // Plein écran, avec la Dynamic Island et la barre d'accueil simulées.
  'iphone-15': { ...devices['iPhone 15'], viewport: { width: 393, height: 852 }, encoche: { top: 59, bottom: 34 } },
  'pixel-8': { ...devices['Pixel 7'], viewport: { width: 412, height: 915 }, encoche: { top: 0, bottom: 24 } },
};

let erreurs = 0;
for (const [nom, { encoche, ...appareil }] of Object.entries(appareils)) {
  for (const theme of ['light', 'dark']) {
    const ctx = await navigateur.newContext({ ...appareil, colorScheme: theme, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: encoche });
    page.on('console', (m) => m.type() === 'error' && (erreurs++, console.log('console:', m.text(), m.location().url)));
    page.on('pageerror', (e) => (erreurs++, console.log('page:', e.message)));
    await page.goto(url);
    await page.waitForSelector('.rubrique');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    const debord = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const base = `captures/${nom}-${theme === 'light' ? 'clair' : 'sombre'}`;
    await page.screenshot({ path: `${base}.png` });
    await page.evaluate(() => scrollTo(0, 700));
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${base}-defile.png` });
    console.log(base, 'débord horizontal :', debord);
    await ctx.close();
  }
}
await navigateur.close();
console.log(erreurs ? `${erreurs} erreur(s)` : 'aucune erreur console');
