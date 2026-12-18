import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Couverture } from '../components/Couverture';
import { Retour } from '../components/Icones';
import { Retenir, Rubriques } from '../components/Rubriques';
import { Sommaire } from '../components/Sommaire';
import { Squelette } from '../components/Squelette';
import { jourEtMois, nomDuJour } from '../lib/dates';
import { estDate } from '../lib/normaliser';
import type { Archives } from '../lib/useArchives';
import type { Favoris } from '../lib/useFavoris';

interface Props {
  date: string;
  archives: Archives;
  favoris: Favoris;
}

export function JourArchive({ date, archives, favoris }: Props): JSX.Element {
  const [echec, setEchec] = useState(false);
  const { ouvrir } = archives;
  const valide = estDate(date);

  useEffect(() => {
    if (!valide) return undefined;
    let actif = true;
    setEchec(false);
    void ouvrir(date).then((ok) => actif && setEchec(!ok));
    return () => {
      actif = false;
    };
  }, [date, valide, ouvrir]);

  const veille = archives.veilles.get(date);
  const retour = (
    <a class="retour" href="#/archives">
      <Retour taille={20} />
      Archives
    </a>
  );
  return (
    <main class="ecran">
      {veille && valide ? (
        <>
          <Couverture
            retour={retour}
            titre={
              <>
                <span>{nomDuJour(date)}</span> <em>{jourEtMois(date)}</em>
              </>
            }
          >
            <Retenir texte={veille.a_retenir} />
          </Couverture>
          <Sommaire rubriques={veille.rubriques} />
          <Rubriques veille={veille} favoris={favoris} siVide="Rien de majeur ce jour-là." />
        </>
      ) : echec || !valide ? (
        <Couverture retour={retour} titre="Cette veille n’est pas disponible" phrase>
          <p class="entete__salut">Elle n’existe pas, ou n’a pas encore été enregistrée pour une lecture hors ligne.</p>
        </Couverture>
      ) : (
        <Squelette />
      )}
    </main>
  );
}
