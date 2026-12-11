import { useEffect, useState } from 'preact/hooks';

/** Événement de Chrome, absent des types standard. */
interface InviteInstallation extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let invite: InviteInstallation | null = null;
const abonnes = new Set<() => void>();
const prevenir = (): void => abonnes.forEach((f) => f());

// Chrome n'émet l'événement qu'une fois, souvent avant le premier rendu : on l'écoute dès l'import.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  invite = e as InviteInstallation;
  prevenir();
});
addEventListener('appinstalled', () => {
  invite = null;
  prevenir();
});

export const estInstallee = (): boolean =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export const estIOS = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export type ModeInstallation = 'ios' | 'invite' | 'aucun';

export function useInstallation(): { mode: ModeInstallation; installer: () => void } {
  const [, rafraichir] = useState(0);
  useEffect(() => {
    const f = (): void => rafraichir((n) => n + 1);
    abonnes.add(f);
    return () => {
      abonnes.delete(f);
    };
  }, []);
  const mode: ModeInstallation = estInstallee() ? 'aucun' : invite ? 'invite' : estIOS() ? 'ios' : 'aucun';
  const installer = (): void => {
    void invite?.prompt();
    invite = null;
    prevenir();
  };
  return { mode, installer };
}
