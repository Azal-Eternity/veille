import type { JSX } from 'preact';

interface Props<T extends string> {
  nom: string;
  legende: string;
  options: { valeur: T; texte: string }[];
  valeur: T;
  onChange: (v: T) => void;
}

/** Sélecteur segmenté : de vrais boutons radio, donc utilisables au clavier. */
export function Choix<T extends string>({ nom, legende, options, valeur, onChange }: Props<T>): JSX.Element {
  return (
    <fieldset class="bloc choix">
      <legend class="bloc__titre">{legende}</legend>
      <div class="segments">
        {options.map((o) => (
          <label key={o.valeur} class="segment" data-valeur={o.valeur}>
            <input
              type="radio"
              name={nom}
              value={o.valeur}
              checked={o.valeur === valeur}
              onChange={() => onChange(o.valeur)}
            />
            <span>{o.texte}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
