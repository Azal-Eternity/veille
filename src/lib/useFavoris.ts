import { useCallback, useEffect, useState } from 'preact/hooks';
import { ecrire, effacer, toutLire } from './stockage';
import type { Item } from './types';

export interface Favori {
  item: Item;
  rubrique: string;
  ajoute: number;
}

export interface Favoris {
  /** Le plus récemment ajouté d'abord. */
  favoris: Favori[];
  estFavori: (url: string) => boolean;
  basculer: (item: Item, rubrique: string) => void;
  remettre: (favori: Favori) => void;
}

const trier = (f: Favori[]): Favori[] => [...f].sort((a, b) => b.ajoute - a.ajoute);

/** Un favori est identifié par l'URL de sa source. */
export function useFavoris(): Favoris {
  const [favoris, setFavoris] = useState<Favori[]>([]);

  useEffect(() => {
    toutLire<Favori>('favoris').then(
      (f) => setFavoris(trier(f)),
      () => undefined,
    );
  }, []);

  const retirer = useCallback((url: string) => setFavoris((l) => l.filter((f) => f.item.source_url !== url)), []);

  const remettre = useCallback(
    (favori: Favori) => {
      const url = favori.item.source_url;
      setFavoris((l) => trier([favori, ...l.filter((f) => f.item.source_url !== url)]));
      ecrire('favoris', url, favori).catch(() => retirer(url));
    },
    [retirer],
  );

  const estFavori = useCallback((url: string) => favoris.some((f) => f.item.source_url === url), [favoris]);

  const basculer = useCallback(
    (item: Item, rubrique: string) => {
      const existant = favoris.find((f) => f.item.source_url === item.source_url);
      if (!existant) {
        remettre({ item, rubrique, ajoute: Date.now() });
        return;
      }
      retirer(item.source_url);
      effacer('favoris', item.source_url).catch(() => setFavoris((l) => trier([existant, ...l])));
    },
    [favoris, remettre, retirer],
  );

  return { favoris, estFavori, basculer, remettre };
}
