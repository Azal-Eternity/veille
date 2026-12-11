import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

export const ONGLETS = ['aujourdhui', 'archives', 'favoris', 'reglages'] as const;
export type Onglet = (typeof ONGLETS)[number];

export interface Route {
  onglet: Onglet;
  /** Suite de l'ancre, par exemple la date dans « #/archives/2026-12-10 ». */
  detail: string;
}

const TITRES: Record<Onglet, string> = {
  aujourdhui: 'Veille',
  archives: 'Archives · Veille',
  favoris: 'Favoris · Veille',
  reglages: 'Réglages · Veille',
};

/** Routage par ancre : GitHub Pages ne sait pas réécrire les URL. */
function lireAncre(): Route {
  const [id, detail] = location.hash.replace(/^#\/?/, '').split('/');
  return { onglet: ONGLETS.find((o) => o === id) ?? 'aujourdhui', detail: detail ?? '' };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(lireAncre);
  const precedente = useRef(route);
  const positions = useRef(new Map<Onglet, number>());

  useEffect(() => {
    history.scrollRestoration = 'manual';
    const suivre = (): void => {
      if (!precedente.current.detail) positions.current.set(precedente.current.onglet, window.scrollY);
      setRoute(lireAncre());
    };
    addEventListener('hashchange', suivre);
    return () => removeEventListener('hashchange', suivre);
  }, []);

  // Revenir d'un détail retrouve la position de la liste ; tout autre changement part du haut.
  useLayoutEffect(() => {
    const retour = precedente.current.detail !== '' && !route.detail && precedente.current.onglet === route.onglet;
    window.scrollTo(0, retour ? (positions.current.get(route.onglet) ?? 0) : 0);
    document.title = TITRES[route.onglet];
    precedente.current = route;
  }, [route]);

  return route;
}
