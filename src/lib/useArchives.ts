import { useCallback, useEffect, useState } from 'preact/hooks';
import { lireIndex, lireVeille } from './api';
import { normaliserVeille } from './normaliser';
import { ecrire, lire, toutLire } from './stockage';
import type { Veille } from './types';

/** Nombre de veilles récentes gardées d'office pour la recherche et le hors ligne. */
const A_GARDER = 90;
const EN_PARALLELE = 4;

export interface Archives {
  /** Dates connues, la plus récente d'abord. */
  dates: string[];
  veilles: ReadonlyMap<string, Veille>;
  pret: boolean;
  ouvrir: (date: string) => Promise<boolean>;
}

/** @param demarrer faux tant que l'accueil charge : les archives ne doivent pas le ralentir. */
export function useArchives(derniere: Veille | null, demarrer: boolean): Archives {
  const [index, setIndex] = useState<string[]>([]);
  const [veilles, setVeilles] = useState<ReadonlyMap<string, Veille>>(new Map());
  const [pret, setPret] = useState(false);

  const ajouter = useCallback((nouvelles: Veille[]) => {
    setVeilles((m) => {
      const suite = new Map(m);
      for (const v of nouvelles) if (v.date) suite.set(v.date, v);
      return suite;
    });
  }, []);

  const ouvrir = useCallback(
    async (date: string): Promise<boolean> => {
      try {
        const v = { ...(await lireVeille(`data/archive/${date}.json`, true)), date };
        ajouter([v]);
        await ecrire('veilles', date, v).catch(() => undefined);
        return true;
      } catch {
        return false;
      }
    },
    [ajouter],
  );

  useEffect(() => {
    if (!demarrer) return undefined;
    let actif = true;
    void (async () => {
      const gardees = (await toutLire<unknown>('veilles').catch(() => []))
        .map(normaliserVeille)
        .filter((v): v is Veille => v !== null && v.date !== '');
      const ancien = (await lire<string[]>('reglages', 'index').catch(() => undefined)) ?? [];
      if (!actif) return;
      ajouter(gardees);
      setIndex((i) => (i.length ? i : ancien));
      let dates = ancien;
      try {
        dates = await lireIndex();
        if (!actif) return;
        setIndex(dates);
        await ecrire('reglages', 'index', dates).catch(() => undefined);
      } catch {
        // Hors ligne : la liste enregistrée suffit.
      }
      setPret(true);
      // Une journée compte plusieurs éditions : la copie du jour de la dernière visite est peut-être incomplète.
      const passees = gardees.map((v) => v.date).filter((d) => d !== derniere?.date).sort();
      const connues = new Set([...passees.slice(0, -1), derniere?.date]);
      const manquantes = [...dates].sort().reverse().slice(0, A_GARDER).filter((d) => !connues.has(d));
      for (let i = 0; actif && i < manquantes.length; i += EN_PARALLELE) {
        await Promise.all(manquantes.slice(i, i + EN_PARALLELE).map(ouvrir));
      }
    })();
    return () => {
      actif = false;
    };
    // Une nouvelle veille reçue signifie que l'index a changé.
  }, [ajouter, ouvrir, demarrer, derniere?.date]);

  useEffect(() => {
    if (derniere?.date) ajouter([derniere]);
  }, [ajouter, derniere]);

  const dates = [...new Set([...index, ...veilles.keys()])].sort().reverse();
  return { dates, veilles, pret, ouvrir };
}
