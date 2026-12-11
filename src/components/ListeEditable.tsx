import type { JSX } from 'preact';
import { useId, useState } from 'preact/hooks';
import { Croix } from './Icones';

interface Props {
  titre: string;
  aide: string;
  exemple: string;
  valeurs: string[];
  /** Renvoie la valeur nettoyée, ou '' si la saisie n'est pas valable. */
  nettoyer: (saisie: string) => string;
  refus: string;
  onChange: (valeurs: string[]) => void;
}

export function ListeEditable({ titre, aide, exemple, valeurs, nettoyer, refus, onChange }: Props): JSX.Element {
  const id = useId();
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState('');

  const ajouter = (e: Event): void => {
    e.preventDefault();
    if (!saisie.trim()) return;
    const valeur = nettoyer(saisie);
    if (!valeur) {
      setErreur(refus);
      return;
    }
    if (!valeurs.some((v) => v.toLowerCase() === valeur.toLowerCase())) onChange([...valeurs, valeur]);
    setSaisie('');
  };

  return (
    <div class="bloc">
      <h3 class="bloc__titre" id={`${id}-t`}>
        {titre}
      </h3>
      <p class="bloc__aide" id={`${id}-a`}>
        {aide}
      </p>
      {valeurs.length > 0 && (
        <ul class="puces">
          {valeurs.map((v) => (
            <li key={v}>
              <button
                type="button"
                class="puce"
                aria-label={`Retirer ${v}`}
                onClick={() => onChange(valeurs.filter((x) => x !== v))}
              >
                {v}
                <Croix taille={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form class="saisie" onSubmit={ajouter}>
        <input
          type="text"
          value={saisie}
          placeholder={exemple}
          aria-labelledby={`${id}-t`}
          aria-describedby={erreur ? `${id}-e` : `${id}-a`}
          aria-invalid={erreur !== ''}
          autocapitalize="none"
          autocomplete="off"
          enterkeyhint="done"
          onInput={(e) => {
            setSaisie(e.currentTarget.value);
            setErreur('');
          }}
        />
        <button type="submit" class="saisie__bouton" disabled={!saisie.trim()}>
          Ajouter
        </button>
      </form>
      {erreur && (
        <p class="erreur" id={`${id}-e`} role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}
