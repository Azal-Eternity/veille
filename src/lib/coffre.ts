/**
 * Chiffre l'abonnement aux notifications avant de l'écrire dans le dépôt, qui est public.
 * Seul le workflow GitHub détient la clé pour l'ouvrir (scripts/notifications.mjs).
 * Format : clé éphémère P-256 (65 octets) + vecteur (12) + AES-GCM, en base64url.
 */
export function octets(base64url: string): Uint8Array<ArrayBuffer> {
  const binaire = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binaire, (c) => c.charCodeAt(0));
}

function base64url(o: Uint8Array): string {
  return btoa(Array.from(o, (x) => String.fromCharCode(x)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function sceller(texte: string, clePublique: string): Promise<string> {
  const courbe = { name: 'ECDH', namedCurve: 'P-256' };
  const destinataire = await crypto.subtle.importKey('raw', octets(clePublique), courbe, false, []);
  const paire = await crypto.subtle.generateKey(courbe, false, ['deriveBits']);
  const ephemere = new Uint8Array(await crypto.subtle.exportKey('raw', paire.publicKey));
  const secret = await crypto.subtle.deriveBits({ name: 'ECDH', public: destinataire }, paire.privateKey, 256);
  const cle = await crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: ephemere, info: new TextEncoder().encode('veille-notifications') },
    await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chiffre = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(texte));
  return base64url(new Uint8Array([...ephemere, ...iv, ...new Uint8Array(chiffre)]));
}
