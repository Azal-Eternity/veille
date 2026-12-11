import { useEffect, useRef, useState } from 'preact/hooks';

const SEUIL = 72;
const MAX = 116;

export interface Tirage {
  /** Décalage courant en px. */
  distance: number;
  /** 0 → 1 : progression vers le déclenchement. */
  progres: number;
  phase: 'repos' | 'tire' | 'actualise';
}

/** Tirer pour rafraîchir, avec une résistance élastique proche d'iOS. */
export function useTirer(action: () => Promise<unknown>): Tirage {
  const [tirage, setTirage] = useState<Tirage>({ distance: 0, progres: 0, phase: 'repos' });
  const actionRef = useRef(action);
  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  useEffect(() => {
    let x0 = 0;
    let y0 = 0;
    let suivi = false;
    let occupe = false;
    let distance = 0;

    const repos = (): void => setTirage({ distance: 0, progres: 0, phase: 'repos' });

    const debut = (e: TouchEvent): void => {
      const t = e.touches[0];
      suivi = !occupe && e.touches.length === 1 && window.scrollY <= 0 && t !== undefined;
      if (t) {
        x0 = t.clientX;
        y0 = t.clientY;
      }
      distance = 0;
    };
    const bouge = (e: TouchEvent): void => {
      const t = e.touches[0];
      if (!suivi || !t) return;
      const dy = t.clientY - y0;
      // Geste horizontal, vers le haut ou à deux doigts : on laisse faire le navigateur.
      if (e.touches.length > 1 || (distance === 0 && (dy <= 0 || Math.abs(t.clientX - x0) > dy))) {
        suivi = false;
        repos();
        return;
      }
      if (e.cancelable) e.preventDefault();
      distance = dy <= 0 ? 0 : MAX * (1 - Math.exp(-dy / 190));
      setTirage({ distance, progres: Math.min(1, distance / SEUIL), phase: 'tire' });
    };
    const fin = (): void => {
      if (!suivi) return;
      suivi = false;
      if (distance < SEUIL) {
        repos();
        return;
      }
      occupe = true;
      setTirage({ distance: 56, progres: 1, phase: 'actualise' });
      const minimum = new Promise((ok) => setTimeout(ok, 650));
      void Promise.allSettled([actionRef.current(), minimum]).then(() => {
        occupe = false;
        repos();
      });
    };
    const annule = (): void => {
      suivi = false;
      if (!occupe) repos();
    };

    addEventListener('touchstart', debut, { passive: true });
    addEventListener('touchmove', bouge, { passive: false });
    addEventListener('touchend', fin);
    addEventListener('touchcancel', annule);
    return () => {
      removeEventListener('touchstart', debut);
      removeEventListener('touchmove', bouge);
      removeEventListener('touchend', fin);
      removeEventListener('touchcancel', annule);
    };
  }, []);

  return tirage;
}
