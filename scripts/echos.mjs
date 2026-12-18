/**
 * Relève les titres que Les Echos publient eux-mêmes sur leur compte officiel Bluesky (API publique, gratuite,
 * sans clé) et garde ceux qui touchent aux rubriques. Le site lesechos.fr, qui refuse les robots, n'est pas visité.
 *
 *   node scripts/echos.mjs <sortie.json> [relevé précédent.json]
 *
 * Lancé par .github/workflows/echos.yml, qui range le résultat sur la branche « sources ».
 */
import { readFileSync, writeFileSync } from 'node:fs';

const COMPTE = 'lesechosfr.bsky.social';
/** Identifiant permanent du compte vérifié : si le nom change de mains, le relevé s'arrête. */
const DID = 'did:plc:tuwg4bd73p5m7jrrmjhl2jix';
const API = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed';
const JOURS = 7;
const MAX = 80;

const mot = (liste, drapeaux = 'u') => new RegExp(`(?<![\\p{L}\\d])(?:${liste})(?![\\p{L}\\d])`, drapeaux);
const SUJETS = {
  epr2: [mot('EDF|EPR ?2?|ASNR|Framatome|Orano|RTE'), mot('nucléaires?|réacteurs?|uranium', 'iu')],
  ia: [mot('IA|Mistral|OpenAI|Anthropic|ChatGPT|Claude|Gemini|Nvidia|xAI|DeepSeek'), mot('intelligence artificielle|data ?centers?|centres? de données', 'iu')],
  tech: [mot('Apple|iPhone|Samsung|Google|Meta|Microsoft|Amazon|Xiaomi|Huawei|Qualcomm|TSMC|ASML|Intel|STMicro\\p{L}*'), mot('smartphones?|semi-conducteurs?|puces?|lunettes connectées', 'iu')],
  dassault: [mot('Dassault Systèmes|OUTSCALE|Outscale|3DEXPERIENCE|SecNumCloud|Daloz'), mot('cloud souverain|jumeaux? numériques?|logiciels? industriels?', 'iu')],
  airbus: [mot('Airbus|A220|A3[2-8]0\\p{L}*|A400M|Safran|Faury'), mot('avionneurs?|aéronautiques?', 'iu')],
};

const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function lire(url, essais = 3) {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`réponse ${r.status}`);
      return r;
    } catch (e) {
      if (n === essais) throw e;
      await pause(2000 * n);
    }
  }
}

/** Le lien court publié par le journal contient l'adresse de l'article ; on la lit sans ouvrir l'article. */
async function adresse(court) {
  const html = await (await lire(court, 2)).text();
  const brut = html.match(/id="urlToFollow" href="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
  if (!brut) return null;
  const u = new URL(brut);
  if (u.protocol !== 'https:' || !/(^|\.)lesechos\.fr$/.test(u.hostname)) return null;
  return u.origin + u.pathname;
}

const propre = (t) => (t ?? '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();

async function relever(sortie, precedent) {
  const limite = Date.now() - JOURS * 86_400_000;
  const posts = [];
  for (let page = 0, curseur = ''; page < 8; page++) {
    const j = await (await lire(`${API}?actor=${COMPTE}&limit=100&filter=posts_no_replies${curseur && `&cursor=${encodeURIComponent(curseur)}`}`)).json();
    posts.push(...j.feed.filter((f) => !f.reason).map((f) => f.post));
    curseur = j.cursor;
    if (!curseur || Date.parse(posts.at(-1)?.record.createdAt) < limite) break;
  }
  if (posts.some((p) => p.author.did !== DID)) throw new Error(`Le compte ${COMPTE} n'est plus celui des Echos : relevé arrêté.`);

  let connus = {};
  try {
    connus = Object.fromEntries(JSON.parse(readFileSync(precedent, 'utf8')).articles.map((a) => [a.publication, a.url]));
  } catch {
    // premier relevé
  }
  const articles = new Map();
  for (const p of posts) {
    const lien = p.embed?.external;
    if (!lien?.title || !lien.uri || Date.parse(p.record.createdAt) < limite) continue;
    const titre = propre(lien.title);
    const chapo = propre(p.record.text).slice(0, 300);
    const sujets = Object.keys(SUJETS).filter((s) => SUJETS[s].some((r) => r.test(`${titre} ${chapo}`)));
    if (!sujets.length) continue;
    const publication = `https://bsky.app/profile/${COMPTE}/post/${p.uri.split('/').at(-1)}`;
    const url = connus[publication] ?? (await adresse(lien.uri).catch(() => null));
    // Un article republié garde sa première date.
    if (url) articles.set(url, { date: p.record.createdAt, sujets, titre, chapo, url, publication });
    if (articles.size >= MAX) break;
  }
  writeFileSync(sortie, JSON.stringify({ schema_version: 1, releve_at: new Date().toISOString(), compte: COMPTE, publications_lues: posts.length, articles: [...articles.values()] }, null, 1) + '\n');
  console.log(`${articles.size} article(s) retenu(s) sur ${posts.length} publications.`);
}

const [sortie, precedent = ''] = process.argv.slice(2);
if (!sortie) throw new Error('Usage : node scripts/echos.mjs <sortie.json> [relevé précédent.json]');
await relever(sortie, precedent);
