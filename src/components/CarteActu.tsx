import { Fragment, type JSX } from 'preact';
import { useId, useState } from 'preact/hooks';
import { dateCourte } from '../lib/dates';
import type { Item } from '../lib/types';
import { Chevron, Partage, Signet, Sortie } from './Icones';

interface Props {
  item: Item;
  une: boolean;
  rang: number;
  favori: boolean;
  onFavori: () => void;
}

export function CarteActu({ item, une, rang, favori, onFavori }: Props): JSX.Element {
  const [ouvert, setOuvert] = useState(false);
  const id = useId();
  const partageable = item.source_url !== '' && typeof navigator.share === 'function';

  const partager = (): void => {
    // L'utilisateur peut refermer la feuille de partage : ce n'est pas une erreur.
    navigator.share({ title: item.titre, url: item.source_url }).catch(() => undefined);
  };

  return (
    <article class={une ? 'carte carte--une' : 'carte'} style={{ '--rang': Math.min(rang, 6) }}>
      <h3 class="carte__titre">
        {item.titre}
        {item.rumeur && (
          <>
            {' '}
            <span class="rumeur">Rumeur</span>
          </>
        )}
      </h3>
      {item.resume && <p class="carte__resume">{item.resume}</p>}

      {item.pourquoi && (
        <div class="pourquoi">
          <button
            type="button"
            class="pourquoi__bouton"
            aria-expanded={ouvert}
            aria-controls={id}
            onClick={() => setOuvert(!ouvert)}
          >
            Pourquoi ça compte
            <Chevron taille={18} />
          </button>
          <div class="pourquoi__volet" id={id} data-ouvert={ouvert} inert={!ouvert}>
            <p>{item.pourquoi}</p>
          </div>
        </div>
      )}

      {item.autres_sources.length > 0 && (
        <p class="aussi">
          <span>Aussi chez</span>
          {item.autres_sources.map((s, i) => (
            <Fragment key={s.url}>
              {i > 0 && <span class="invisible">,</span>}
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                <span>{s.nom}</span>
                <Sortie taille={14} />
                <span class="invisible"> (nouvel onglet)</span>
              </a>
            </Fragment>
          ))}
        </p>
      )}

      {(item.source_nom || item.source_url) && (
        <footer class="carte__pied">
          <div class="source">
            {item.source_url ? (
              <a href={item.source_url} target="_blank" rel="noopener noreferrer">
                <span>{item.source_nom || new URL(item.source_url).hostname.replace(/^www\./, '')}</span>
                <Sortie taille={16} />
                <span class="invisible"> (nouvel onglet)</span>
              </a>
            ) : (
              <span>{item.source_nom}</span>
            )}
            {item.date_info && <time dateTime={item.date_info}>{dateCourte(item.date_info)}</time>}
          </div>
          {item.source_url && (
            <div class="carte__actions">
              {partageable && (
                <button type="button" class="action" aria-label={`Partager : ${item.titre}`} onClick={partager}>
                  <Partage taille={21} />
                </button>
              )}
              <button
                type="button"
                class="action action--favori"
                aria-pressed={favori}
                aria-label={`Favori : ${item.titre}`}
                onClick={onFavori}
              >
                <Signet taille={21} plein={favori} />
              </button>
            </div>
          )}
        </footer>
      )}
    </article>
  );
}
