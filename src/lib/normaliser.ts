import { FUSIONNEES } from './config';
import type { Item, Revue, Rubrique, Source, Veille } from './types';

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Espaces insécables du français : jamais de « : » ou de « ! » en début de ligne. */
const typographier = (s: string): string =>
  s.replace(/ (?=[:»€%])/g, '\u00a0').replace(/ (?=[;!?])/g, '\u202f').replace(/« /g, '«\u00a0');

const texte = (v: unknown): string => (typeof v === 'string' ? typographier(v.trim()) : '');
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** N'accepte que http(s) : un lien « javascript: » ne doit jamais devenir cliquable. */
export function urlSure(v: unknown): string {
  try {
    const u = new URL(texte(v));
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

export const estDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

const hote = (url: string): string => new URL(url).hostname.replace(/^www\./, '');

/** Autres sources d'un même fait : liens sûrs, sans doublon, quatre au plus. */
function normaliserSources(v: unknown, principale: string): Source[] {
  const vues = new Set([principale]);
  const sources: Source[] = [];
  for (const s of liste(v)) {
    if (!estObjet(s)) continue;
    const url = urlSure(s.url);
    if (!url || vues.has(url)) continue;
    vues.add(url);
    sources.push({ nom: texte(s.nom) || hote(url), url });
  }
  return sources.slice(0, 4);
}

const NOMS: Record<string, string> = {
  epr2: 'EPR2',
  ia: 'IA',
  tech: 'Tech',
  dassault: 'Dassault Systèmes',
  airbus: 'Airbus',
};

function normaliserItem(brut: unknown): Item | null {
  if (!estObjet(brut)) return null;
  const titre = texte(brut.titre);
  const resume = texte(brut.resume);
  if (!titre && !resume) return null;
  const source_url = urlSure(brut.source_url);
  return {
    titre: titre || resume,
    resume: titre ? resume : '',
    pourquoi: texte(brut.pourquoi),
    importance: typeof brut.importance === 'number' ? brut.importance : 99,
    rumeur: brut.rumeur === true,
    source_nom: texte(brut.source_nom),
    source_url,
    autres_sources: normaliserSources(brut.autres_sources, source_url),
    date_info: estDate(brut.date_info) ? brut.date_info : '',
  };
}

function normaliserRubrique(brut: unknown): Rubrique | null {
  if (!estObjet(brut)) return null;
  const id = texte(brut.id);
  const nom = texte(brut.nom) || NOMS[id] || id;
  if (!nom) return null;
  const items = liste(brut.items)
    .map(normaliserItem)
    .filter((i): i is Item => i !== null)
    .sort((a, b) => a.importance - b.importance);
  return { id, nom, items, vide: items.length === 0 };
}

/** Range les rubriques fusionnées (Mistral AI) à la suite de leur rubrique d'accueil, y compris dans les archives. */
function fusionner(rubriques: Rubrique[]): Rubrique[] {
  const suite: Rubrique[] = [];
  for (const r of rubriques) {
    const id = FUSIONNEES[r.id] ?? r.id;
    const accueil = id === r.id ? undefined : suite.find((s) => s.id === id);
    if (accueil) {
      accueil.items = [...accueil.items, ...r.items].map((item, i) => ({ ...item, importance: i + 1 }));
      accueil.vide = accueil.items.length === 0;
    } else suite.push(id === r.id ? r : { ...r, id, nom: NOMS[id] ?? r.nom });
  }
  return suite;
}

/**
 * Lit une veille quelle que soit sa schema_version : tout ce qui est lisible est
 * gardé, le reste est ignoré. Ne renvoie null que s'il n'y a rien à afficher.
 */
export function normaliserVeille(brut: unknown): Veille | null {
  if (!estObjet(brut)) return null;
  const rubriques = fusionner(
    liste(brut.rubriques)
      .map(normaliserRubrique)
      .filter((r): r is Rubrique => r !== null),
  );
  const a_retenir = texte(brut.a_retenir);
  if (rubriques.length === 0 && !a_retenir) return null;
  const generated_at = texte(brut.generated_at);
  const jourGenere = generated_at.slice(0, 10);
  return {
    date: estDate(brut.date) ? brut.date : estDate(jourGenere) ? jourGenere : '',
    titre: texte(brut.titre),
    generated_at: Number.isNaN(Date.parse(generated_at)) ? '' : generated_at,
    rubriques,
    a_retenir,
    exemple: brut.exemple === true,
  };
}

export function normaliserRevue(brut: unknown): Revue | null {
  if (!estObjet(brut) || typeof brut.verifiee_at !== 'string' || Number.isNaN(Date.parse(brut.verifiee_at))) return null;
  return { verifiee_at: brut.verifiee_at, resultat: brut.resultat === 'rien' ? 'rien' : 'publiee' };
}
