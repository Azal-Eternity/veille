import type { JSX } from 'preact';
import { Monogramme } from './Monogramme';

export function Squelette(): JSX.Element {
  return (
    <div role="status">
      <span class="invisible">Chargement de la veille…</span>
      <div class="couverture">
        <div class="enseigne">
          <span class="enseigne__nom" aria-hidden="true">
            Veille
          </span>
          <Monogramme hauteur={40} />
        </div>
        <div class="sq sq--date" />
        <div class="sq sq--date sq--date2" />
        <div class="sq sq--retenir" />
      </div>
      <div class="rubrique">
        {[0, 1].map((i) => (
          <div class="carte" key={i}>
            <div class="sq sq--titre" />
            <div class="sq sq--titre sq--court" />
            <div class="sq sq--ligne" />
            <div class="sq sq--ligne sq--court" />
          </div>
        ))}
      </div>
    </div>
  );
}
