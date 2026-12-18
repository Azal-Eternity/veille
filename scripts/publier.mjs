/**
 * Publie la veille du jour. Utilisé par la tâche planifiée :
 *   node scripts/publier.mjs /tmp/veille.json             vérifie seulement
 *   node scripts/publier.mjs /tmp/veille.json --pousser   vérifie, écrit data/ et envoie sur main
 *   node scripts/publier.mjs --rien-de-neuf --pousser     note seulement l'heure de la revue (data/verification.json)
 *
 * Entrée : { "rubriques": [{ "id": "epr2", "items": [...] }], "a_retenir": "…" }
 * Une actu = un fait : les autres médias qui le rapportent vont dans "autres_sources" (4 au plus).
 * La date, le titre, l'index et l'archive sont calculés ici. Une veille mal formée est refusée en bloc.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const RUBRIQUES = {
  epr2: ['⚛️', 'EPR2'],
  ia: ['🤖', 'IA'],
  tech: ['📱', 'Tech'],
  dassault: ['🧊', 'Dassault Systèmes'],
  mistral: ['🌬️', 'Mistral AI'],
  airbus: ['✈️', 'Airbus'],
};
const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function verifier(entree, config, jour) {
  const erreurs = [];
  const vues = new Set();
  const actives = (config.rubriques_actives ?? Object.keys(RUBRIQUES)).filter((id) => id in RUBRIQUES);
  const max = config.max_items_par_rubrique ?? 5;
  const exclues = (config.sources_exclues ?? []).map((s) => String(s).toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, ''));
  const plusVieux = new Date(Date.parse(jour) - 7 * 864e5).toISOString().slice(0, 10);

  /** Lien http(s), hors sources exclues, jamais réutilisé : un fait n'apparaît qu'une fois. */
  const lien = (url, ou) => {
    let hote = '';
    try {
      const u = new URL(url);
      hote = u.hostname.toLowerCase().replace(/^www\./, '');
      if (!/^https?:$/.test(u.protocol)) erreurs.push(`${ou} : lien non http(s)`);
    } catch {
      erreurs.push(`${ou} : lien illisible`);
    }
    if (exclues.some((s) => s && (hote === s || hote.endsWith(`.${s}`)))) erreurs.push(`${ou} : source exclue (${hote})`);
    if (url && vues.has(url)) erreurs.push(`${ou} : lien déjà utilisé ailleurs (même fait ? fusionner les deux actus)`);
    vues.add(url);
    return url;
  };

  const champ = (item, nom, longueur, ou) => {
    const v = typeof item[nom] === 'string' ? item[nom].trim() : '';
    if (!v) erreurs.push(`${ou} : « ${nom} » manque`);
    if (v.length > longueur) erreurs.push(`${ou} : « ${nom} » dépasse ${longueur} caractères (${v.length})`);
    return v;
  };

  const donnees = Array.isArray(entree.rubriques) ? entree.rubriques : [];
  const rubriques = actives.map((id) => {
    const trouvee = donnees.find((r) => r?.id === id);
    if (!trouvee) erreurs.push(`la rubrique « ${id} » manque (mets "items": [] si rien de majeur)`);
    const bruts = Array.isArray(trouvee?.items) ? trouvee.items : [];
    if (bruts.length > max) erreurs.push(`${id} : ${bruts.length} actus, ${max} au maximum`);
    const items = bruts.map((item, i) => {
      const ou = `${id} n° ${i + 1}`;
      const source_url = lien(champ(item, 'source_url', 600, ou), ou);
      const autres = item.autres_sources ?? [];
      if (!Array.isArray(autres) || autres.length > 4) erreurs.push(`${ou} : « autres_sources » doit être une liste de 4 sources au plus`);
      const autres_sources = (Array.isArray(autres) ? autres : []).map((s, j) => {
        const ici = `${ou}, autre source n° ${j + 1}`;
        return { nom: champ(s ?? {}, 'nom', 40, ici), url: lien(champ(s ?? {}, 'url', 600, ici), ici) };
      });
      const date_info = champ(item, 'date_info', 10, ou);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date_info) || date_info > jour || date_info < plusVieux) {
        erreurs.push(`${ou} : date_info « ${date_info} » hors de la période ${plusVieux} à ${jour}`);
      }
      return {
        titre: champ(item, 'titre', 110, ou),
        resume: champ(item, 'resume', 260, ou),
        pourquoi: champ(item, 'pourquoi', 260, ou),
        importance: i + 1,
        rumeur: item.rumeur === true,
        source_nom: champ(item, 'source_nom', 40, ou),
        source_url,
        ...(autres_sources.length ? { autres_sources } : {}),
        date_info,
      };
    });
    const [emoji, nom] = RUBRIQUES[id];
    return { id, emoji, nom, vide: items.length === 0, items };
  });

  const a_retenir = champ(entree, 'a_retenir', 220, 'veille');
  if (rubriques.every((r) => r.vide)) erreurs.push('aucune actu : rien à publier');
  if (erreurs.length) throw new Error(`Veille refusée :\n- ${erreurs.join('\n- ')}`);

  const long = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(jour));
  return { schema_version: 1, date: jour, titre: `Veille du ${long}`, generated_at: new Date().toISOString(), rubriques, a_retenir };
}

/** L'app affiche l'heure de la dernière revue, même quand elle n'a rien trouvé. */
const noterRevue = (resultat, instant = new Date().toISOString()) =>
  writeFileSync('data/verification.json', `${JSON.stringify({ schema_version: 1, verifiee_at: instant, resultat }, null, 2)}\n`);

function ecrire(veille) {
  mkdirSync('data/archive', { recursive: true });
  for (const f of readdirSync('data/archive')) if (lire(`data/archive/${f}`).exemple) rmSync(`data/archive/${f}`);
  const json = JSON.stringify(veille, null, 2) + '\n';
  writeFileSync(`data/archive/${veille.date}.json`, json);
  writeFileSync('data/latest.json', json);
  const jours = readdirSync('data/archive').map((f) => f.replace('.json', '')).sort().reverse();
  writeFileSync('data/index.json', JSON.stringify(jours) + '\n');
  noterRevue('publiee', veille.generated_at);
}

const [fichier, option] = process.argv.slice(2);
try {
  if (!fichier) throw new Error('Usage : node scripts/publier.mjs <veille.json> [--pousser], ou --rien-de-neuf --pousser');
  const rien = fichier === '--rien-de-neuf';
  const entree = rien ? null : lire(fichier);
  const jour = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
  if (option !== '--pousser') {
    if (rien) {
      console.log('Ajoute --pousser pour noter la revue.');
      process.exit();
    }
    verifier(entree, lire('config/config.json'), jour);
    console.log('Veille valide. Ajoute --pousser pour la publier.');
  } else {
    if (git('status', '--porcelain')) throw new Error('Le dépôt contient des modifications en cours : publication annulée.');
    for (let essai = 1; ; essai++) {
      // Toujours repartir de main : l'app y écrit aussi (config.json).
      git('fetch', 'origin', 'main');
      git('checkout', '--quiet', '--detach', 'FETCH_HEAD');
      if (rien) noterRevue('rien');
      else ecrire(verifier(entree, lire('config/config.json'), jour));
      git('add', '--all', 'data');
      git('-c', 'user.name=Azal-Eternity', '-c', 'user.email=297644030+Azal-Eternity@users.noreply.github.com', 'commit', '--quiet', '-m', rien ? `Veille du ${jour} : rien de neuf` : `Veille du ${jour}`);
      try {
        git('push', 'origin', 'HEAD:refs/heads/main');
        break;
      } catch (e) {
        if (essai === 3) throw e;
      }
    }
    console.log(`${rien ? 'Revue notée' : `Veille du ${jour} publiée`} sur main (${git('rev-parse', '--short', 'HEAD')}).`);
  }
} catch (e) {
  console.error(e.message);
  if (e.stderr) console.error(String(e.stderr));
  process.exitCode = 1;
}
