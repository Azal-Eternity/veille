import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { BanniereInstallation } from './components/BanniereInstallation';
import { BarreOnglets } from './components/BarreOnglets';
import { useRoute } from './lib/routeur';
import { useArchives } from './lib/useArchives';
import { useConfig } from './lib/useConfig';
import { useFavoris } from './lib/useFavoris';
import { useToast } from './lib/useToast';
import { useVeille } from './lib/useVeille';
import { Archives } from './screens/Archives';
import { Aujourdhui } from './screens/Aujourdhui';
import { Favoris } from './screens/Favoris';
import { JourArchive } from './screens/JourArchive';
import { Reglages } from './screens/Reglages';

export function App(): JSX.Element {
  const { onglet, detail } = useRoute();
  const jour = useVeille();
  const favoris = useFavoris();
  const archives = useArchives(jour.veille, jour.statut !== 'chargement');
  const reglages = useConfig();
  const { toast, notifier, fermer } = useToast();
  const [requete, setRequete] = useState('');

  let ecran: JSX.Element;
  if (onglet === 'archives' && detail) {
    ecran = <JourArchive date={detail} archives={archives} favoris={favoris} />;
  } else if (onglet === 'archives') {
    ecran = <Archives archives={archives} requete={requete} onRequete={setRequete} />;
  } else if (onglet === 'favoris') {
    ecran = <Favoris favoris={favoris} notifier={notifier} />;
  } else if (onglet === 'reglages') {
    ecran = <Reglages reglages={reglages} notifier={notifier} />;
  } else {
    ecran = <Aujourdhui jour={jour} favoris={favoris} />;
  }

  return (
    <>
      <div class="bandeau-statut" aria-hidden="true" />
      {ecran}
      <div class="flottant">
        <div role="status">
          {toast && (
            <div class="toast" key={toast.id}>
              <span>{toast.texte}</span>
              {toast.annuler && (
                <button
                  type="button"
                  onClick={() => {
                    toast.annuler?.();
                    fermer();
                  }}
                >
                  Annuler
                </button>
              )}
            </div>
          )}
        </div>
        {jour.veille && <BanniereInstallation />}
      </div>
      <BarreOnglets actif={onglet} detail={detail !== ''} />
    </>
  );
}
