import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Reglages } from '../lib/useConfig';
import { NOTIFICATIONS_PRETES, useNotifications, type EtatNotifications } from '../lib/useNotifications';

interface Props {
  reglages: Reglages;
  notifier: (texte: string) => void;
}

const EXPLICATIONS: Partial<Record<EtatNotifications, string>> = {
  'a-installer': 'Installe d’abord Veille sur l’écran d’accueil, puis ouvre-la depuis son icône.',
  bloquees: 'Les notifications de Veille sont bloquées. Autorise-les dans les réglages de ton téléphone.',
  incompatible: 'Ce navigateur ne gère pas les notifications.',
};

export function Notifications(props: Props): JSX.Element | null {
  return NOTIFICATIONS_PRETES ? <Section {...props} /> : null;
}

function Section({ reglages, notifier }: Props): JSX.Element {
  const notifications = useNotifications(reglages);
  const [copieRefusee, setCopieRefusee] = useState(false);
  const { etat, relie, code, occupe, erreur } = notifications;
  const explication = EXPLICATIONS[etat];
  const message = `Active les notifications de Veille pour cet appareil : ${code}`;

  const copier = (): void => {
    navigator.clipboard.writeText(message).then(
      () => notifier('Code copié'),
      () => setCopieRefusee(true),
    );
  };

  return (
    <section class="section" aria-labelledby="s-notifications">
      <h2 id="s-notifications">Notifications</h2>
      <div class="groupe">
        {explication ? (
          <div class="bloc">
            <p>{explication}</p>
          </div>
        ) : (
          <button
            type="button"
            role="switch"
            aria-checked={etat === 'actives'}
            aria-busy={occupe}
            class="ligne ligne--bascule"
            disabled={etat === 'inconnu'}
            onClick={() => void notifications.basculer()}
          >
            <span class="ligne__texte">
              Me prévenir
              <span class="ligne__aide">Dès qu’une veille est prête</span>
            </span>
            <span class="bascule" aria-hidden="true" />
          </button>
        )}
        {etat === 'actives' && !relie && !occupe && (
          <div class="bloc">
            <p class="bloc__titre">Dernière étape</p>
            {reglages.jetonPresent ? (
              <>
                <p class="bloc__aide">Cet appareil n’est pas encore relié à ta veille.</p>
                <button type="button" class="saisie__bouton" onClick={() => void notifications.relier()}>
                  Relier cet appareil
                </button>
              </>
            ) : (
              <>
                <p class="bloc__aide">
                  Copie ce code, puis colle-le dans ta conversation avec Claude. Il est chiffré : tu peux l’envoyer sans
                  risque.
                </p>
                <button type="button" class="saisie__bouton" onClick={copier}>
                  Copier le code
                </button>
                {copieRefusee && (
                  <div class="saisie">
                    <input type="text" readOnly value={message} aria-label="Code à copier" onFocus={(e) => e.currentTarget.select()} />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {erreur && (
        <p class="erreur" role="alert">
          {erreur}
        </p>
      )}
    </section>
  );
}
