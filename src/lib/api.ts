import { estDate, normaliserVeille } from './normaliser';
import type { Veille } from './types';

/**
 * « reload » contourne le cache du navigateur et la stratégie stale-while-revalidate
 * du service worker : c'est ce qui rend « Mis à jour à l'instant » vrai.
 */
export async function lireJson(chemin: string, frais = false): Promise<unknown> {
  const rep = await fetch(`${import.meta.env.BASE_URL}${chemin}`, frais ? { cache: 'reload' } : {});
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  return rep.json();
}

export async function lireVeille(chemin: string, frais = false): Promise<Veille> {
  const veille = normaliserVeille(await lireJson(chemin, frais));
  if (!veille) throw new Error('Veille illisible');
  return veille;
}

export async function lireIndex(): Promise<string[]> {
  const brut = await lireJson('data/index.json', true);
  return Array.isArray(brut) ? brut.filter(estDate) : [];
}
