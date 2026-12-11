import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useInstallation } from '../lib/installation';
import { Croix, Partage } from './Icones';

const CLE = 'installation-proposee';

function dejaVue(): boolean {
  try {
    return localStorage.getItem(CLE) !== null;
  } catch {
    return true;
  }
}

/** Proposée une seule fois : elle est marquée comme vue dès qu'elle s'affiche. */
export function BanniereInstallation(): JSX.Element | null {
  const { mode, installer } = useInstallation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (mode === 'aucun' || dejaVue()) return undefined;
    const id = setTimeout(() => {
      localStorage.setItem(CLE, new Date().toISOString());
      setVisible(true);
    }, 2500);
    return () => clearTimeout(id);
  }, [mode]);

  if (!visible || mode === 'aucun') return null;
  return (
    <aside class="banniere" aria-label="Installer l’app">
      <p>
        {mode === 'ios' ? (
          <>
            Pour l’installer, touche{' '}
            <span class="banniere__icone">
              <Partage taille={18} />
            </span>{' '}
            Partager, puis « Sur l’écran d’accueil ».
          </>
        ) : (
          'Garde ta veille à portée de main, comme une app.'
        )}
      </p>
      {mode === 'invite' && (
        <button
          type="button"
          class="banniere__bouton"
          onClick={() => {
            installer();
            setVisible(false);
          }}
        >
          Installer
        </button>
      )}
      <button type="button" class="action" aria-label="Fermer" onClick={() => setVisible(false)}>
        <Croix taille={18} />
      </button>
    </aside>
  );
}
