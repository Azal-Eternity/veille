import { useCallback, useEffect, useState } from 'preact/hooks';
import { lireJson } from './api';
import { normaliserConfig, PAR_DEFAUT, type Config } from './config';
import { depotDeLAdresse, ecrireConfig, ErreurGitHub } from './github';
import { ecrire, effacer, lire } from './stockage';

interface Brouillon {
  config: Config;
  enAttente: boolean;
}

export interface Reglages {
  config: Config;
  /** Des changements n'ont pas encore été envoyés dans le dépôt. */
  enAttente: boolean;
  envoi: boolean;
  erreur: string;
  depot: string;
  jetonPresent: boolean;
  modifier: (changement: Partial<Config>) => void;
  choisirDepot: (depot: string) => void;
  garderJeton: (jeton: string) => Promise<boolean>;
  oublierJeton: () => Promise<void>;
  /** true si config.json a bien été écrit dans le dépôt. */
  synchroniser: () => Promise<boolean>;
}

export function useConfig(): Reglages {
  const [{ config, enAttente }, setBrouillon] = useState<Brouillon>({ config: PAR_DEFAUT, enAttente: false });
  const [depot, setDepot] = useState(depotDeLAdresse);
  const [jetonPresent, setJetonPresent] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const garder = useCallback((b: Brouillon) => {
    setBrouillon(b);
    ecrire('reglages', 'config', b).catch(() => undefined);
  }, []);

  useEffect(() => {
    let actif = true;
    void (async () => {
      const [brouillon, jeton, depotGarde] = await Promise.all([
        lire<Brouillon>('reglages', 'config').catch(() => undefined),
        lire<string>('reglages', 'jeton').catch(() => undefined),
        lire<string>('reglages', 'depot').catch(() => undefined),
      ]);
      if (!actif) return;
      setJetonPresent(Boolean(jeton));
      if (depotGarde) setDepot(depotGarde);
      if (brouillon) setBrouillon({ ...brouillon, config: normaliserConfig(brouillon.config) });
      await relire();
    })();

    /** Les réglages envoyés depuis un autre appareil, sauf si celui-ci a des changements en attente. */
    async function relire(): Promise<void> {
      const brouillon = await lire<Brouillon>('reglages', 'config').catch(() => undefined);
      if (brouillon?.enAttente) return;
      try {
        const publiee = normaliserConfig(await lireJson('config/config.json', true));
        // Juste après un envoi, le site publié a une ou deux minutes de retard sur le dépôt.
        const plusRecente = !brouillon || publiee.updated_at > brouillon.config.updated_at;
        if (actif && plusRecente) setBrouillon((b) => (b.enAttente ? b : { config: publiee, enAttente: false }));
      } catch {
        // Hors ligne : on garde la dernière configuration connue.
      }
    }
    const retour = (): void => {
      if (document.visibilityState === 'visible') void relire();
    };
    document.addEventListener('visibilitychange', retour);
    return () => {
      actif = false;
      document.removeEventListener('visibilitychange', retour);
    };
  }, []);

  const modifier = useCallback(
    (changement: Partial<Config>) => {
      setErreur('');
      garder({ config: { ...config, ...changement }, enAttente: true });
    },
    [config, garder],
  );

  const choisirDepot = useCallback((d: string) => {
    setDepot(d);
    ecrire('reglages', 'depot', d).catch(() => undefined);
  }, []);

  const garderJeton = useCallback(async (jeton: string): Promise<boolean> => {
    try {
      await ecrire('reglages', 'jeton', jeton);
    } catch {
      return false;
    }
    setJetonPresent(true);
    setErreur('');
    return true;
  }, []);

  const oublierJeton = useCallback(async (): Promise<void> => {
    await effacer('reglages', 'jeton');
    setJetonPresent(false);
    setErreur('');
  }, []);

  const synchroniser = useCallback(async (): Promise<boolean> => {
    setErreur('');
    setEnvoi(true);
    try {
      const jeton = await lire<string>('reglages', 'jeton');
      if (!jeton) throw new ErreurGitHub('Colle d’abord ton jeton GitHub.');
      const envoyee = { ...config, updated_at: new Date().toISOString() };
      await ecrireConfig(depot, jeton, envoyee);
      // Un réglage changé pendant l'envoi reste à envoyer.
      setBrouillon((b) => {
        const suite = b.config === config ? { config: envoyee, enAttente: false } : b;
        ecrire('reglages', 'config', suite).catch(() => undefined);
        return suite;
      });
      return true;
    } catch (e) {
      setErreur(e instanceof ErreurGitHub ? e.message : 'La synchronisation a échoué. Réessaie.');
      return false;
    } finally {
      setEnvoi(false);
    }
  }, [config, depot]);

  return {
    config,
    enAttente,
    envoi,
    erreur,
    depot,
    jetonPresent,
    modifier,
    choisirDepot,
    garderJeton,
    oublierJeton,
    synchroniser,
  };
}
