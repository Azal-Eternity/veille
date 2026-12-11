import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { Choix } from '../components/Choix';
import { Connexion } from '../components/Connexion';
import { IconeRubrique, Moins, Plus } from '../components/Icones';
import { ListeEditable } from '../components/ListeEditable';
import { Notifications } from '../components/Notifications';
import { TitreRepliable } from '../components/TitreRepliable';
import { choisir, tailleActuelle, themeActuel, type Taille, type Theme } from '../lib/apparence';
import { domaine, MAX_ITEMS, RUBRIQUES } from '../lib/config';
import { useInstallation } from '../lib/installation';
import type { Reglages as DonneesReglages } from '../lib/useConfig';

interface Props {
  reglages: DonneesReglages;
  notifier: (texte: string) => void;
}

export function Reglages({ reglages, notifier }: Props): JSX.Element {
  const { config, modifier } = reglages;
  const [theme, setTheme] = useState(themeActuel);
  const [taille, setTaille] = useState(tailleActuelle);
  const { mode, installer } = useInstallation();
  const actives = config.rubriques_actives;
  const max = config.max_items_par_rubrique;

  const synchroniser = async (): Promise<void> => {
    if (await reglages.synchroniser()) notifier('Réglages envoyés à ta veille');
  };

  const etat = reglages.envoi
    ? 'Envoi en cours…'
    : !reglages.jetonPresent
      ? 'Colle d’abord ton jeton GitHub ci-dessous.'
      : reglages.enAttente
        ? 'Des changements n’ont pas encore été envoyés.'
        : config.updated_at
          ? 'À jour. Appliqué à la prochaine veille.'
          : '';

  return (
    <main class="ecran">
      <TitreRepliable court="Réglages">Réglages</TitreRepliable>

      <section class="section" aria-labelledby="s-veille">
        <h2 id="s-veille">Ma veille</h2>
        <div class="groupe">
          {RUBRIQUES.map((r) => {
            const active = actives.includes(r.id);
            const derniere = active && actives.length === 1;
            return (
              <button
                key={r.id}
                type="button"
                role="switch"
                aria-checked={active}
                class="ligne ligne--bascule"
                onClick={() => {
                  if (derniere) {
                    notifier('Garde au moins une rubrique');
                    return;
                  }
                  modifier({
                    rubriques_actives: active ? actives.filter((x) => x !== r.id) : [...actives, r.id],
                  });
                }}
              >
                <IconeRubrique id={r.id} taille={24} />
                <span class="ligne__texte">{r.nom}</span>
                <span class="bascule" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div class="groupe">
          <div class="ligne" role="group" aria-labelledby="r-max">
            <span class="ligne__texte" id="r-max">
              Actus par rubrique
              <span class="ligne__aide">Au maximum</span>
            </span>
            <button
              type="button"
              class="pas"
              aria-label="Moins d’actus"
              disabled={max <= MAX_ITEMS.min}
              onClick={() => modifier({ max_items_par_rubrique: max - 1 })}
            >
              <Moins taille={20} />
            </button>
            <output class="pas__valeur" aria-live="polite">
              {max}
            </output>
            <button
              type="button"
              class="pas"
              aria-label="Plus d’actus"
              disabled={max >= MAX_ITEMS.max}
              onClick={() => modifier({ max_items_par_rubrique: max + 1 })}
            >
              <Plus taille={20} />
            </button>
          </div>
        </div>

        <div class="groupe">
          <ListeEditable
            titre="Mots-clés prioritaires"
            aide="Les actus qui les citent passent en premier."
            exemple="Flamanville"
            valeurs={config.mots_cles_prioritaires}
            nettoyer={(s) => s.trim()}
            refus="Écris un mot-clé."
            onChange={(v) => modifier({ mots_cles_prioritaires: v })}
          />
          <ListeEditable
            titre="Sources exclues"
            aide="Ces sites n’apparaîtront plus dans ta veille."
            exemple="exemple.com"
            valeurs={config.sources_exclues}
            nettoyer={domaine}
            refus="Écris un nom de site, par exemple exemple.com."
            onChange={(v) => modifier({ sources_exclues: v })}
          />
        </div>

        <button
          type="button"
          class="bouton bouton--large"
          disabled={reglages.envoi || !reglages.jetonPresent}
          onClick={() => void synchroniser()}
        >
          Synchroniser avec la veille
        </button>
        <p class="etat" role="status">
          {etat}
        </p>
        {reglages.erreur && (
          <p class="erreur" role="alert">
            {reglages.erreur}
          </p>
        )}
      </section>

      <Notifications reglages={reglages} notifier={notifier} />

      <section class="section" aria-labelledby="s-github">
        <h2 id="s-github">Connexion GitHub</h2>
        <Connexion reglages={reglages} notifier={notifier} />
      </section>

      <section class="section" aria-labelledby="s-affichage">
        <h2 id="s-affichage">Affichage</h2>
        <div class="groupe">
          <Choix<Theme>
            nom="theme"
            legende="Thème"
            options={[
              { valeur: 'auto', texte: 'Auto' },
              { valeur: 'clair', texte: 'Clair' },
              { valeur: 'sombre', texte: 'Sombre' },
            ]}
            valeur={theme}
            onChange={(v) => {
              choisir('theme', v);
              setTheme(v);
            }}
          />
          <Choix<Taille>
            nom="taille"
            legende="Taille du texte"
            options={[
              { valeur: 'petite', texte: 'Petite' },
              { valeur: 'normale', texte: 'Normale' },
              { valeur: 'grande', texte: 'Grande' },
            ]}
            valeur={taille}
            onChange={(v) => {
              choisir('taille', v);
              setTaille(v);
            }}
          />
        </div>
      </section>

      {mode !== 'aucun' && (
        <section class="section" aria-labelledby="s-installer">
          <h2 id="s-installer">Installer l’app</h2>
          <div class="groupe">
            {mode === 'invite' ? (
              <button type="button" class="ligne ligne--bouton" onClick={installer}>
                Installer Veille
              </button>
            ) : (
              <div class="bloc">
                <p>Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».</p>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
