import type { JSX } from 'preact';
import type { Favoris } from '../lib/useFavoris';
import type { Veille } from '../lib/types';
import { CarteActu } from './CarteActu';
import { IconeRubrique } from './Icones';

interface Props {
  veille: Veille;
  favoris: Favoris;
  /** Texte d'une rubrique sans actu. */
  siVide: string;
}

/** « À retenir » puis les rubriques : partagé par l'accueil et les archives. */
export function Rubriques({ veille, favoris, siVide }: Props): JSX.Element {
  let rang = 0;
  return (
    <>
      {veille.a_retenir && (
        <section class="retenir" aria-labelledby="retenir">
          <h2 id="retenir">À retenir</h2>
          <p>{veille.a_retenir}</p>
        </section>
      )}
      {veille.rubriques.map((r, i) => (
        <section class="rubrique" key={r.id || i} aria-labelledby={`rubrique-${i}`}>
          <h2 class="rubrique__titre" id={`rubrique-${i}`}>
            <IconeRubrique id={r.id} taille={24} />
            {r.nom}
          </h2>
          {r.vide ? (
            <p class="rubrique__vide">{siVide}</p>
          ) : (
            r.items.map((item, n) => (
              <CarteActu
                key={item.source_url || item.titre}
                item={item}
                une={n === 0}
                rang={rang++}
                favori={favoris.estFavori(item.source_url)}
                onFavori={() => favoris.basculer(item, r.nom)}
              />
            ))
          )}
        </section>
      ))}
      {veille.exemple && <p class="note">Données d’exemple, remplacées dès ta première veille.</p>}
    </>
  );
}
