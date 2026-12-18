import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Couverture } from '../components/Couverture';
import { Retenir, Rubriques } from '../components/Rubriques';
import { Sommaire } from '../components/Sommaire';
import { Squelette } from '../components/Squelette';
import { aujourdhui, ilYA, jourEtMois, nomDuJour, quand, salutation } from '../lib/dates';
import type { Favoris } from '../lib/useFavoris';
import { useTirer } from '../lib/useTirer';
import type { VeilleDuJour } from '../lib/useVeille';

const PRENOM = 'Salah-Eddine';

/** Réévalue « il y a X min » sans attendre un nouveau chargement. */
function useMaintenant(): number {
  const [t, setT] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), 20_000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export function Aujourdhui({ jour, favoris }: { jour: VeilleDuJour; favoris: Favoris }): JSX.Element {
  const { veille, revue, recue, statut, horsLigne, rafraichir } = jour;
  const tirage = useTirer(rafraichir);
  const maintenant = Math.max(useMaintenant(), recue);

  let corps: JSX.Element;
  if (veille) {
    const date = veille.date || aujourdhui();
    corps = (
      <>
        <Couverture
          titre={
            <>
              <span>{nomDuJour(date)}</span> <em>{jourEtMois(date)}</em>
            </>
          }
        >
          <p class="entete__salut">
            {salutation()} {PRENOM}
          </p>
          <Retenir texte={veille.a_retenir} />
          <div class="entete__meta">
            {veille.generated_at && (
              <p class="entete__maj">Mise à jour {quand(veille.generated_at, new Date(maintenant))}</p>
            )}
            {revue?.resultat === 'rien' && revue.verifiee_at > veille.generated_at && (
              <p>Revue {quand(revue.verifiee_at, new Date(maintenant))} : rien de neuf</p>
            )}
            <button type="button" onClick={() => void rafraichir()}>
              {horsLigne ? 'Hors ligne, chargée ' : 'Chargée '}
              {ilYA(recue, maintenant)} · <b>Actualiser</b>
            </button>
          </div>
        </Couverture>
        <Sommaire rubriques={veille.rubriques} />
        <Rubriques veille={veille} favoris={favoris} siVide="Rien de majeur aujourd’hui." />
      </>
    );
  } else if (statut === 'erreur') {
    corps = (
      <Couverture titre="La veille n’a pas pu être chargée" phrase>
        <p class="entete__salut">Vérifie ta connexion, puis réessaie.</p>
        <button type="button" class="bouton" onClick={() => void rafraichir()}>
          Réessayer
        </button>
      </Couverture>
    );
  } else {
    corps = <Squelette />;
  }

  return (
    <>
      <div
        class="tirage"
        data-phase={tirage.phase}
        style={{ '--progres': tirage.progres, '--distance': `${tirage.distance}px` }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="9.5" pathLength="100" />
        </svg>
      </div>
      <p class="invisible" role="status">
        {tirage.phase === 'actualise' ? 'Actualisation…' : ''}
      </p>
      <main class="ecran" data-phase={tirage.phase} style={{ '--tirage': `${tirage.distance}px` }}>
        {corps}
      </main>
    </>
  );
}
