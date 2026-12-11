import type { JSX } from 'preact';
import { useMemo } from 'preact/hooks';
import { Boite, Croix, Loupe } from '../components/Icones';
import { TitreRepliable } from '../components/TitreRepliable';
import { dateCourte, dateLongue, moisEtAnnee, nomDuJour } from '../lib/dates';
import { chercher, decouper, motsDe } from '../lib/recherche';
import type { Archives as DonneesArchives } from '../lib/useArchives';

function Surligne({ texte, mots }: { texte: string; mots: string[] }): JSX.Element {
  return <>{decouper(texte, mots).map((m, i) => (m.trouve ? <mark key={i}>{m.texte}</mark> : m.texte))}</>;
}

function Resultats({ archives, requete }: { archives: DonneesArchives; requete: string }): JSX.Element {
  const resultats = useMemo(() => chercher([...archives.veilles.values()], requete), [archives.veilles, requete]);
  const mots = motsDe(requete);
  return (
    <>
      <p class="compte" role="status">
        {resultats.length === 0
          ? `Aucune actu pour « ${requete.trim()} »`
          : `${resultats.length} résultat${resultats.length > 1 ? 's' : ''}`}
      </p>
      <ul class="lignes">
        {resultats.map((r, i) => (
          <li key={`${r.date}-${i}`}>
            <a class="resultat" href={`#/archives/${r.date}`}>
              <span class="resultat__titre">
                <Surligne texte={r.titre} mots={mots} />
              </span>
              {r.extrait && (
                <span class="resultat__extrait">
                  <Surligne texte={r.extrait} mots={mots} />
                </span>
              )}
              <span class="resultat__meta">
                {r.rubrique}, {dateCourte(r.date)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

function Liste({ archives }: { archives: DonneesArchives }): JSX.Element {
  const mois = new Map<string, string[]>();
  for (const d of archives.dates) {
    const cle = d.slice(0, 7);
    mois.set(cle, [...(mois.get(cle) ?? []), d]);
  }
  return (
    <>
      {[...mois].map(([cle, dates]) => (
        <section class="mois" key={cle} aria-labelledby={`mois-${cle}`}>
          <h2 id={`mois-${cle}`}>{moisEtAnnee(`${cle}-01`)}</h2>
          <ul class="lignes">
            {dates.map((d) => (
              <li key={d}>
                <a class="jour" href={`#/archives/${d}`}>
                  <span class="invisible">{dateLongue(d)}</span>
                  <span class="jour__numero" aria-hidden="true">
                    {Number(d.slice(8))}
                  </span>
                  <span class="jour__texte">
                    <span class="jour__nom" aria-hidden="true">
                      {nomDuJour(d)}
                    </span>
                    <span class="jour__retenir">{archives.veilles.get(d)?.a_retenir ?? ''}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

interface Props {
  archives: DonneesArchives;
  requete: string;
  onRequete: (r: string) => void;
}

export function Archives({ archives, requete, onRequete }: Props): JSX.Element {
  const enRecherche = motsDe(requete).length > 0;
  const n = archives.veilles.size;
  return (
    <main class="ecran">
      <TitreRepliable court="Archives">Archives</TitreRepliable>
      <form class="recherche" role="search" onSubmit={(e) => e.preventDefault()}>
        <Loupe taille={20} />
        <input
          type="search"
          value={requete}
          onInput={(e) => onRequete(e.currentTarget.value)}
          placeholder="Rechercher"
          aria-label="Rechercher dans les veilles"
          autocomplete="off"
          enterkeyhint="search"
        />
        {requete && (
          <button type="button" class="action" aria-label="Effacer la recherche" onClick={() => onRequete('')}>
            <Croix taille={18} />
          </button>
        )}
      </form>
      {enRecherche ? (
        <Resultats archives={archives} requete={requete} />
      ) : archives.dates.length > 0 ? (
        <>
          <Liste archives={archives} />
          <p class="note">
            {n} veille{n > 1 ? 's' : ''} lisible{n > 1 ? 's' : ''} hors ligne
          </p>
        </>
      ) : archives.pret ? (
        <div class="rien">
          <Boite taille={32} />
          <p>Tes veilles passées apparaîtront ici, une par jour.</p>
        </div>
      ) : (
        <div role="status" style={{ marginTop: '40px' }}>
          <span class="invisible">Chargement des archives…</span>
          {[0, 1, 2].map((i) => (
            <div class="sq" key={i} style={{ height: '64px', marginBottom: '16px' }} />
          ))}
        </div>
      )}
    </main>
  );
}
