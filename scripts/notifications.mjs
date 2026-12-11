/**
 * Notifications de l'app (Web Push), sans dépendance ni service à payer.
 *   node scripts/notifications.mjs cles      à lancer une seule fois : crée les clés et les confie à GitHub
 *   node scripts/notifications.mjs envoyer   lancé par le workflow, après chaque mise en ligne
 *
 * Les abonnements des appareils sont dans config/appareils.json, chiffrés par l'app (src/lib/coffre.ts).
 */
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { subtle } = globalThis.crypto;
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const AGE_MAX = 3 * 3600e3;

const b64 = (o) => Buffer.from(o).toString('base64url');
const de64 = (t) => new Uint8Array(Buffer.from(t, 'base64url'));
const texte = (t) => new TextEncoder().encode(t);
const coller = (...parts) => new Uint8Array(Buffer.concat(parts));

// --- Clés -------------------------------------------------------------------------------------

/** Deux paires : « signature » prouve aux serveurs de push que l'envoi vient de nous, « coffre » ouvre les abonnements. */
export function genererCles() {
  const paire = () => {
    const jwk = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    return { jwk, publique: b64(coller(new Uint8Array([4]), de64(jwk.x), de64(jwk.y))) };
  };
  const signature = paire();
  const coffre = paire();
  return {
    publique: `${signature.publique}.${coffre.publique}`,
    privee: JSON.stringify({ publique: signature.publique, signature: signature.jwk, coffre: coffre.jwk }),
  };
}

function installerCles() {
  process.chdir(fileURLToPath(new URL('..', import.meta.url)));
  const gh = (args, input) => execFileSync('gh', args, { encoding: 'utf8', input });
  if (/^NOTIFICATIONS_PUBLIQUE\b/m.test(gh(['variable', 'list']))) {
    console.log('Les clés existent déjà : rien à faire.');
    return;
  }
  const { publique, privee } = genererCles();
  // La clé privée passe par l'entrée standard : elle n'est ni affichée, ni écrite sur ce PC.
  gh(['secret', 'set', 'NOTIFICATIONS_CLES'], privee);
  gh(['variable', 'set', 'NOTIFICATIONS_PUBLIQUE'], publique);
  gh(['workflow', 'run', 'deploy.yml', '--ref', 'main']);
  console.log('Clés installées. Veille se met à jour : le réglage « Notifications » apparaîtra dans deux minutes.');
}

// --- Chiffrement ------------------------------------------------------------------------------

async function deriver(secret, sel, info, taille) {
  const cle = await subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, cle, taille * 8));
}

async function secretCommun(privee, publiqueBrute) {
  const publique = await subtle.importKey('raw', publiqueBrute, ECDH, false, []);
  return new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: publique }, privee, 256));
}

/** Déchiffre ce que l'app a scellé. */
export async function ouvrir(code, privee) {
  const o = de64(code);
  const [ephemere, iv, chiffre] = [o.slice(0, 65), o.slice(65, 77), o.slice(77)];
  const maCle = await subtle.importKey('jwk', JSON.parse(privee).coffre, ECDH, false, ['deriveBits']);
  const brute = await deriver(await secretCommun(maCle, ephemere), ephemere, texte('veille-notifications'), 32);
  const cle = await subtle.importKey('raw', brute, 'AES-GCM', false, ['decrypt']);
  return new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv }, cle, chiffre));
}

/** Corps d'un message Web Push : RFC 8291, encodage aes128gcm (RFC 8188). */
async function chiffrerMessage(message, { p256dh, auth }) {
  const appareil = de64(p256dh);
  const paire = await subtle.generateKey(ECDH, true, ['deriveBits']);
  const nous = new Uint8Array(await subtle.exportKey('raw', paire.publicKey));
  const commun = await secretCommun(paire.privateKey, appareil);
  const ikm = await deriver(commun, de64(auth), coller(texte('WebPush: info\0'), appareil, nous), 32);
  const sel = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const cle = await subtle.importKey('raw', await deriver(ikm, sel, texte('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await deriver(ikm, sel, texte('Content-Encoding: nonce\0'), 12);
  const chiffre = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, cle, coller(texte(message), new Uint8Array([2]))));
  const enTete = new Uint8Array([0, 0, 16, 0, 65]); // taille d'enregistrement 4096, clé de 65 octets
  return coller(sel, enTete, nous, chiffre);
}

/** Signature VAPID : RFC 8292. */
async function signer(adresse, cles) {
  const cle = await subtle.importKey('jwk', cles.signature, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const corps = {
    aud: new URL(adresse).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: `https://github.com/${process.env.GITHUB_REPOSITORY ?? 'Azal-Eternity/veille'}`,
  };
  const jeton = [{ typ: 'JWT', alg: 'ES256' }, corps].map((p) => b64(texte(JSON.stringify(p)))).join('.');
  const signature = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, texte(jeton));
  return `vapid t=${jeton}.${b64(signature)}, k=${cles.publique}`;
}

// --- Envoi ------------------------------------------------------------------------------------

async function envoyerA(abonnement, message, cles) {
  const { endpoint, keys } = abonnement;
  if (!endpoint.startsWith('https://')) throw new Error('adresse refusée');
  for (let essai = 0; ; essai++) {
    const rep = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: await signer(endpoint, cles),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: String(6 * 3600),
        Urgency: 'high',
        Topic: 'veille',
      },
      body: await chiffrerMessage(JSON.stringify(message), keys),
    });
    if ((rep.status === 429 || rep.status >= 500) && essai < 2) {
      await new Promise((ok) => setTimeout(ok, 5000));
      continue;
    }
    return { statut: rep.status, detail: rep.ok ? '' : (await rep.text()).slice(0, 200) };
  }
}

/** Le message à envoyer, ou null s'il n'y a rien de nouveau. */
function composer() {
  if (process.env.ESSAI === 'true') return { titre: 'Veille', texte: 'Les notifications fonctionnent.' };
  const veille = JSON.parse(readFileSync('data/latest.json', 'utf8'));
  const age = Date.now() - Date.parse(veille.generated_at);
  // AVANT : date de la veille en ligne juste avant ce déploiement. Inconnue, on se fie à l'âge seul.
  const { AVANT } = process.env;
  const nouvelle = AVANT ? veille.generated_at !== AVANT && age < AGE_MAX : age < 20 * 60e3;
  return nouvelle && !veille.exemple ? { titre: 'Ta veille est prête', texte: veille.a_retenir ?? '' } : null;
}

async function envoyer() {
  const message = composer();
  if (!message) return console.log('Pas de nouvelle veille : aucune notification.');
  const { appareils = {} } = existsSync('config/appareils.json') ? JSON.parse(readFileSync('config/appareils.json', 'utf8')) : {};
  if (Object.keys(appareils).length === 0) return console.log('Aucun appareil à prévenir.');
  const privee = process.env.NOTIFICATIONS_CLES;
  if (!privee) throw new Error('Le secret NOTIFICATIONS_CLES manque. Lance : node scripts/notifications.mjs cles');

  // Les journaux du workflow sont publics : jamais d'adresse d'abonnement ici.
  for (const [id, code] of Object.entries(appareils)) {
    const nom = `Appareil ${id.slice(0, 4)}`;
    try {
      const { statut, detail } = await envoyerA(JSON.parse(await ouvrir(code, privee)), message, JSON.parse(privee));
      if (statut === 404 || statut === 410) console.log(`::warning::${nom} : désabonné, à réactiver dans Réglages.`);
      else if (statut >= 400) throw new Error(`refus ${statut} ${detail}`);
      else console.log(`${nom} : envoyée (${statut}).`);
    } catch (e) {
      console.log(`::error::${nom} : ${e.message}`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const action = { cles: installerCles, envoyer }[process.argv[2]];
  if (action) await action();
  else console.log('Usage : node scripts/notifications.mjs cles | envoyer');
}
