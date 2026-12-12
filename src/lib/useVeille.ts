import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { lireJson, lireVeille } from './api';
import { normaliserRevue } from './normaliser';
import { ecrire, lire } from './stockage';
import type { Revue, Veille } from './types';

interface Cache {
  veille: Veille;
  recue: number;
  revue?: Revue | null;
}

export interface EtatVeille {
  veille: Veille | null;
  /** Dernier passage de la tâche, même sans nouvelle veille. */
  revue: Revue | null;
  /** Instant de la dernière réception réussie. */
  recue: number;
  statut: 'chargement' | 'pret' | 'erreur';
  /** Le dernier essai réseau a échoué, mais une veille en cache est affichée. */
  horsLigne: boolean;
}

const CLE = 'derniere-veille';

export interface VeilleDuJour extends EtatVeille {
  rafraichir: () => Promise<boolean>;
}

export function useVeille(): VeilleDuJour {
  const [etat, setEtat] = useState<EtatVeille>({ veille: null, revue: null, recue: 0, statut: 'chargement', horsLigne: false });
  const enCours = useRef<Promise<boolean> | null>(null);

  const rafraichir = useCallback((): Promise<boolean> => {
    enCours.current ??= (async () => {
      try {
        const [veille, revue] = await Promise.all([
          lireVeille('data/latest.json', true),
          // Facultative : absente tant que la tâche n'a rien noté.
          lireJson('data/verification.json', true).then(normaliserRevue, () => null),
        ]);
        const recue = Date.now();
        setEtat({ veille, revue, recue, statut: 'pret', horsLigne: false });
        // Le cache est un confort : s'il échoue (navigation privée), l'app continue.
        await Promise.allSettled([
          ecrire('reglages', CLE, { veille, recue, revue } satisfies Cache),
          veille.date ? ecrire('veilles', veille.date, veille) : Promise.resolve(),
        ]);
        return true;
      } catch {
        setEtat((e) => ({ ...e, statut: e.veille ? 'pret' : 'erreur', horsLigne: e.veille !== null }));
        return false;
      } finally {
        enCours.current = null;
      }
    })();
    return enCours.current;
  }, []);

  useEffect(() => {
    void (async () => {
      const cache = await lire<Cache>('reglages', CLE).catch(() => undefined);
      if (cache) setEtat((e) => (e.veille ? e : { ...cache, revue: cache.revue ?? null, statut: 'pret', horsLigne: false }));
      await rafraichir();
    })();
    const retour = (): void => {
      if (document.visibilityState === 'visible') void rafraichir();
    };
    document.addEventListener('visibilitychange', retour);
    return () => document.removeEventListener('visibilitychange', retour);
  }, [rafraichir]);

  return { ...etat, rafraichir };
}
