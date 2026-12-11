declare global {
  interface Window {
    /** Défini par public/apparence.js, chargé avant l'app. */
    appliquerApparence?: () => void;
  }
}

export const THEMES = ['auto', 'clair', 'sombre'] as const;
export const TAILLES = ['petite', 'normale', 'grande'] as const;
export type Theme = (typeof THEMES)[number];
export type Taille = (typeof TAILLES)[number];

function lire(cle: string): string {
  try {
    return localStorage.getItem(cle) ?? '';
  } catch {
    return '';
  }
}

export const themeActuel = (): Theme => THEMES.find((t) => t === lire('theme')) ?? 'auto';
export const tailleActuelle = (): Taille => TAILLES.find((t) => t === lire('taille')) ?? 'normale';

export function choisir(cle: 'theme' | 'taille', valeur: string): void {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    // Stockage refusé (navigation privée) : le choix vaut pour cette visite seulement.
    document.documentElement.dataset[cle] = valeur;
    return;
  }
  window.appliquerApparence?.();
}
