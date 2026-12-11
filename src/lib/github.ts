import type { Config } from './config';

/** Erreur dont le message peut être montré tel quel. */
export class ErreurGitHub extends Error {}

export const depotValide = (d: string): boolean => /^[\w-]+\/[\w.-]+$/.test(d);

/** Déduit « compte/depot » d'une adresse https://compte.github.io/depot/. */
export function depotDeLAdresse(): string {
  const compte = /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1];
  const depot = location.pathname.split('/')[1];
  return compte && depot ? `${compte}/${depot}` : '';
}

function encoder(texte: string): string {
  return btoa(Array.from(new TextEncoder().encode(texte), (o) => String.fromCharCode(o)).join(''));
}

function decoder(base64: string): string {
  const binaire = atob(base64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binaire, (c) => c.charCodeAt(0)));
}

async function appeler(depot: string, jeton: string, chemin: string, options: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(`https://api.github.com/repos/${depot}/contents/${chemin}`, {
      ...options,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${jeton}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
  } catch {
    throw new ErreurGitHub('GitHub est injoignable. Vérifie ta connexion, puis réessaie.');
  }
}

function expliquer(statut: number): ErreurGitHub {
  switch (statut) {
    case 401:
      return new ErreurGitHub('Jeton refusé ou expiré. Oublie-le, puis colle un nouveau jeton.');
    case 403:
      return new ErreurGitHub('Ce jeton ne peut pas écrire ici. Vérifie qu’il a la permission « Contents : Read and write ».');
    case 404:
      return new ErreurGitHub('Dépôt introuvable avec ce jeton. Vérifie son nom et le dépôt autorisé par le jeton.');
    case 409:
    case 422:
      return new ErreurGitHub('Le fichier a changé entre-temps. Réessaie dans un instant.');
    default:
      return new ErreurGitHub(`GitHub a répondu par une erreur (${statut}). Réessaie plus tard.`);
  }
}

interface Fichier {
  sha?: string;
  contenu: Record<string, unknown>;
}

async function lireFichier(depot: string, jeton: string, chemin: string): Promise<Fichier> {
  const rep = await appeler(depot, jeton, chemin);
  // 404 : le fichier n'existe pas encore, l'écriture dira si c'est le dépôt qui manque.
  if (rep.status === 404) return { contenu: {} };
  if (!rep.ok) throw expliquer(rep.status);
  const brut = (await rep.json()) as { sha: string; content?: string };
  try {
    const contenu: unknown = JSON.parse(decoder(brut.content ?? ''));
    if (typeof contenu === 'object' && contenu !== null) {
      return { sha: brut.sha, contenu: contenu as Record<string, unknown> };
    }
  } catch {
    // Fichier illisible : il sera remplacé.
  }
  return { sha: brut.sha, contenu: {} };
}

/** Relit un fichier JSON du dépôt, le transforme, puis l'enregistre. */
async function modifierFichier(
  depot: string,
  jeton: string,
  chemin: string,
  message: string,
  transformer: (contenu: Record<string, unknown>) => Record<string, unknown>,
): Promise<void> {
  for (let essai = 0; ; essai++) {
    const { sha, contenu } = await lireFichier(depot, jeton, chemin);
    const rep = await appeler(depot, jeton, chemin, {
      method: 'PUT',
      body: JSON.stringify({
        message,
        content: encoder(`${JSON.stringify(transformer(contenu), null, 2)}\n`),
        ...(sha ? { sha } : {}),
      }),
    });
    if (rep.ok) return;
    // Un autre commit est passé entre la lecture et l'écriture : on relit une fois.
    if ((rep.status === 409 || rep.status === 422) && essai === 0) continue;
    throw expliquer(rep.status);
  }
}

/** Écrit config.json. Les champs inconnus déjà présents sont conservés. */
export const ecrireConfig = (depot: string, jeton: string, config: Config): Promise<void> =>
  modifierFichier(depot, jeton, 'config/config.json', 'config: préférences mises à jour depuis l’app', (contenu) => ({
    schema_version: 1,
    ...contenu,
    ...config,
  }));

/** Ajoute cet appareil à ceux qui reçoivent les notifications, ou le retire si code vaut null. */
export const ecrireAppareil = (depot: string, jeton: string, id: string, code: string | null): Promise<void> =>
  modifierFichier(depot, jeton, 'config/appareils.json', 'notifications: appareils mis à jour depuis l’app', (contenu) => {
    const appareils = { ...(contenu.appareils as Record<string, string> | undefined) };
    if (code) appareils[id] = code;
    else Reflect.deleteProperty(appareils, id);
    return { schema_version: 1, ...contenu, appareils };
  });
