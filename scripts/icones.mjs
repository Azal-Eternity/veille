/**
 * Génère les icônes et les écrans de démarrage iOS dans public/.
 *   npm run icones
 * Le monogramme est dessiné ici en SVG, puis rendu en PNG par Chrome via Playwright.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const OR = '#C9A66B';
const NOIR = '#0E0E0E';
const IVOIRE = '#F7F5F0';
const OR_FONCE = '#B08D57';

// « V » à fort contraste : plein à gauche, délié à droite, empattements filiformes.
const V =
  'M108 138H234V147C214 149 205 154 205 165C205 171 207 178 211 188L279 341L338 190C342 179 344 171 344 165C344 154 335 149 314 147V138H404V147C385 150 375 158 366 180L273 384H254L155 172C148 157 139 150 108 147Z';

const svg = (fond, encre, echelle = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${fond}"/><path fill="${encre}" transform="translate(256 256) scale(${echelle}) translate(-256 -261)" d="${V}"/></svg>`;

mkdirSync('public/icones', { recursive: true });
rmSync('public/demarrage', { recursive: true, force: true });
mkdirSync('public/demarrage', { recursive: true });
writeFileSync('public/icones/icone.svg', svg(NOIR, OR) + '\n');

const navigateur = await chromium.launch({ channel: 'chrome' });

async function rendre(chemin, largeur, hauteur, html) {
  const page = await navigateur.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 });
  await page.setContent(`<style>*{margin:0}body{overflow:hidden}svg{display:block}</style>${html}`);
  await page.screenshot({ path: chemin });
  await page.close();
}

for (const [nom, taille, echelle] of [
  ['icone-192', 192, 1],
  ['icone-512', 512, 1],
  ['icone-maskable-192', 192, 0.86],
  ['icone-maskable-512', 512, 0.86],
  ['apple-touch-icon', 180, 1],
  ['favicon-32', 32, 1.35],
]) {
  await rendre(`public/icones/${nom}.png`, taille, taille, svg(NOIR, OR, echelle).replace('<svg', `<svg width="${taille}" height="${taille}"`));
}

// Badge de la barre d'état Android : seule la transparence compte.
{
  const page = await navigateur.newPage({ viewport: { width: 96, height: 96 }, deviceScaleFactor: 1 });
  await page.setContent(
    `<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="90 95 332 332"><path fill="#fff" d="${V}"/></svg>`,
  );
  await page.screenshot({ path: 'public/icones/badge-96.png', omitBackground: true });
  await page.close();
}

for (const { l, h, r } of JSON.parse(readFileSync('scripts/ecrans-demarrage.json', 'utf8'))) {
  for (const [theme, fond, encre] of [
    ['clair', IVOIRE, OR_FONCE],
    ['sombre', NOIR, OR],
  ]) {
    const cote = 150 * r;
    await rendre(
      `public/demarrage/${l}x${h}@${r}-${theme}.png`,
      l * r,
      h * r,
      `<body style="background:${fond};display:grid;place-items:center;height:100vh">${svg(fond, encre).replace('<svg', `<svg width="${cote}" height="${cote}"`)}</body>`,
    );
  }
}
await navigateur.close();
