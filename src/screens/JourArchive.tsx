import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Retour } from '../components/Icones';
import { Rubriques } from '../components/Rubriques';
import { Squelette } from '../components/Squelette';
import { TitreRepliable } from '../components/TitreRepliable';
import { dateCourte, jourEtMois, nomDuJour } from '../lib/dates';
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
  return (
    <main class="ecran ecran--detail">
      <a class="retour" href="#/archives">
        <Retour taille={22} />
        Archives
      </a>
      {veille && valide ? (
        <>
          <TitreRepliable court={`${nomDuJour(date)} ${dateCourte(date)}`}>
            <span>{nomDuJour(date)}</span> <span>{jourEtMois(date)}</span>
          </TitreRepliable>
          <div class="detail">
            <Rubriques veille={veille} favoris={favoris} siVide="Rien de majeur ce jour-là." />
          </div>
        </>
      ) : echec || !valide ? (
        <div class="vide">
          <h1>Cette veille n’est pas disponible</h1>
          <p>Elle n’existe pas, ou n’a pas encore été enregistrée pour une lecture hors ligne.</p>
        </div>
      ) : (
        <Squelette />
      )}
    </main>
  );
}
