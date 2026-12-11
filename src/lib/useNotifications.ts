import { useCallback, useEffect, useState } from 'preact/hooks';
import { lireJson } from './api';
import { octets, sceller } from './coffre';
import { ecrireAppareil, ErreurGitHub } from './github';
import { estInstallee, estIOS } from './installation';
import { ecrire, effacer, lire } from './stockage';
import type { Reglages } from './useConfig';

/** Clés publiques « signature.coffre », fournies au build par la variable GitHub NOTIFICATIONS_PUBLIQUE. */
const [SIGNATURE = '', COFFRE = ''] = String(import.meta.env.VITE_NOTIFICATIONS ?? '').split('.');
export const NOTIFICATIONS_PRETES = SIGNATURE !== '' && COFFRE !== '';

const CLE = 'notifications';

interface Appareil {
  id: string;
  endpoint: string;
  /** Abonnement chiffré, seul à sortir de l'appareil. */
  code: string;
  /** Le dépôt connaît cet appareil. */
  relie: boolean;
}

export type EtatNotifications = 'inconnu' | 'incompatible' | 'a-installer' | 'bloquees' | 'inactives' | 'actives';

export interface Notifications {
  etat: EtatNotifications;
  relie: boolean;
  code: string;
  occupe: boolean;
  erreur: string;
  basculer: () => Promise<void>;
  relier: () => Promise<void>;
}

function etatDeDepart(): EtatNotifications {
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    return estIOS() && !estInstallee() ? 'a-installer' : 'incompatible';
  }
  return Notification.permission === 'denied' ? 'bloquees' : 'inconnu';
}

const serviceWorkerPret = (): Promise<ServiceWorkerRegistration> =>
  Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, ko) => setTimeout(() => ko(new Error('Service worker absent')), 10_000)),
  ]);

async function abonner(): Promise<PushSubscription> {
  const { pushManager } = await serviceWorkerPret();
  const options = { userVisibleOnly: true, applicationServerKey: octets(SIGNATURE) };
  try {
    return await pushManager.subscribe(options);
  } catch {
    // Un ancien abonnement, créé avec d'autres clés, bloque le nouveau.
    await (await pushManager.getSubscription())?.unsubscribe();
    return pushManager.subscribe(options);
  }
}

export function useNotifications({ depot }: Reglages): Notifications {
  const [etat, setEtat] = useState<EtatNotifications>(etatDeDepart);
  const [appareil, setAppareil] = useState<Appareil | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');

  const garder = useCallback(async (a: Appareil): Promise<void> => {
    setAppareil(a);
    await ecrire('reglages', CLE, a);
  }, []);

  useEffect(() => {
    if (etat !== 'inconnu') return;
    void (async () => {
      const connu = await lire<Appareil>('reglages', CLE).catch(() => undefined);
      const sw = await navigator.serviceWorker.getRegistration().catch(() => undefined);
      const abonnement = await sw?.pushManager.getSubscription().catch(() => null);
      if (!connu || abonnement?.endpoint !== connu.endpoint) {
        setEtat('inactives');
        return;
      }
      setAppareil(connu);
      setEtat('actives');
      if (connu.relie) return;
      // Le code a pu être ajouté au dépôt depuis un autre appareil.
      const publies = (await lireJson('config/appareils.json', true).catch(() => null)) as {
        appareils?: Record<string, string>;
      } | null;
      if (publies?.appareils?.[connu.id] === connu.code) await garder({ ...connu, relie: true });
    })();
  }, [etat, garder]);

  /** Avec un jeton, l'appareil s'inscrit seul. Sans jeton, il reste à transmettre le code. */
  const inscrire = async (a: Appareil): Promise<void> => {
    const jeton = await lire<string>('reglages', 'jeton').catch(() => undefined);
    if (!jeton) return;
    await ecrireAppareil(depot, jeton, a.id, a.code);
    await garder({ ...a, relie: true });
  };

  const activer = async (): Promise<void> => {
    // En premier : iOS n'accepte la demande que dans le geste de l'utilisateur.
    const reponse = await Notification.requestPermission();
    if (reponse !== 'granted') {
      if (reponse === 'denied') setEtat('bloquees');
      return;
    }
    const abonnement = await abonner();
    const connu = await lire<Appareil>('reglages', CLE).catch(() => undefined);
    const nouveau: Appareil = {
      id: connu?.id ?? crypto.randomUUID(),
      endpoint: abonnement.endpoint,
      code: await sceller(JSON.stringify(abonnement), COFFRE),
      relie: false,
    };
    await garder(nouveau);
    setEtat('actives');
    await inscrire(nouveau);
  };

  const desactiver = async (): Promise<void> => {
    const sw = await serviceWorkerPret();
    await (await sw.pushManager.getSubscription())?.unsubscribe();
    await effacer('reglages', CLE);
    setEtat('inactives');
    setAppareil(null);
    const jeton = await lire<string>('reglages', 'jeton').catch(() => undefined);
    // Facultatif : un appareil désabonné ne reçoit de toute façon plus rien.
    if (appareil?.relie && jeton) await ecrireAppareil(depot, jeton, appareil.id, null).catch(() => undefined);
  };

  const tenter = async (action: () => Promise<void>): Promise<void> => {
    if (occupe) return;
    setErreur('');
    setOccupe(true);
    try {
      await action();
    } catch (e) {
      setErreur(e instanceof ErreurGitHub ? e.message : 'L’opération a échoué. Vérifie ta connexion, puis réessaie.');
    } finally {
      setOccupe(false);
    }
  };

  return {
    etat,
    relie: appareil?.relie ?? false,
    code: appareil ? `${appareil.id}:${appareil.code}` : '',
    occupe,
    erreur,
    basculer: () => tenter(etat === 'actives' ? desactiver : activer),
    relier: () => tenter(() => (appareil ? inscrire(appareil) : Promise.resolve())),
  };
}
