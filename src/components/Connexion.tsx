import type { JSX } from 'preact';
import { useId, useState } from 'preact/hooks';
import { depotValide } from '../lib/github';
import type { Reglages } from '../lib/useConfig';

interface Props {
  reglages: Reglages;
  notifier: (texte: string) => void;
}

export function Connexion({ reglages, notifier }: Props): JSX.Element {
  const id = useId();
  const [jeton, setJeton] = useState('');
  const [depot, setDepot] = useState<string | null>(null);
  const [erreur, setErreur] = useState('');
  const depotSaisi = depot ?? reglages.depot;

  const enregistrer = async (e: Event): Promise<void> => {
    e.preventDefault();
    const propre = jeton.trim();
    const d = depotSaisi.trim();
    if (!depotValide(d)) {
      setErreur('Indique le dépôt sous la forme compte/depot.');
      return;
    }
    // Un jeton classique ouvrirait tous les dépôts du compte : on le refuse.
    if (!propre.startsWith('github_pat_')) {
      setErreur('Il faut un jeton « fine-grained », qui commence par github_pat_.');
      return;
    }
    reglages.choisirDepot(d);
    if (await reglages.garderJeton(propre)) {
      setJeton('');
      setDepot(null);
      notifier('Jeton enregistré sur cet appareil');
    } else {
      setErreur('Cet appareil refuse d’enregistrer le jeton. Quitte la navigation privée.');
    }
  };

  if (reglages.jetonPresent) {
    return (
      <div class="groupe">
        <div class="ligne">
          <span class="ligne__texte">
            Jeton enregistré
            <span class="ligne__aide">Dépôt {reglages.depot}</span>
          </span>
        </div>
        <button
          type="button"
          class="ligne ligne--bouton"
          onClick={() =>
            void reglages.oublierJeton().then(
              () => notifier('Jeton effacé de cet appareil'),
              () => notifier('Le jeton n’a pas pu être effacé'),
            )
          }
        >
          Oublier le jeton
        </button>
      </div>
    );
  }

  return (
    <form class="groupe" onSubmit={(e) => void enregistrer(e)} autocomplete="off">
      <div class="bloc">
        <label class="bloc__titre" for={`${id}-d`}>
          Dépôt
        </label>
        <div class="saisie">
          <input
            id={`${id}-d`}
            type="text"
            value={depotSaisi}
            placeholder="compte/veille"
            autocapitalize="none"
            autocomplete="off"
            spellcheck={false}
            onInput={(e) => {
              setDepot(e.currentTarget.value);
              setErreur('');
            }}
          />
        </div>
      </div>
      <div class="bloc">
        <label class="bloc__titre" for={`${id}-j`}>
          Jeton GitHub
        </label>
        <p class="bloc__aide" id={`${id}-a`}>
          À coller une seule fois. Il reste sur cet appareil et ne sert qu’à écrire tes réglages.
        </p>
        <div class="saisie">
          <input
            id={`${id}-j`}
            type="password"
            value={jeton}
            placeholder="github_pat_…"
            autocomplete="off"
            spellcheck={false}
            aria-describedby={`${id}-a`}
            aria-invalid={erreur !== ''}
            onInput={(e) => {
              setJeton(e.currentTarget.value);
              setErreur('');
            }}
          />
          <button type="submit" class="saisie__bouton" disabled={!jeton.trim()}>
            Enregistrer
          </button>
        </div>
        {erreur && (
          <p class="erreur" role="alert">
            {erreur}
          </p>
        )}
      </div>
    </form>
  );
}
