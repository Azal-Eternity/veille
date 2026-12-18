export interface Config {
  rubriques_actives: string[];
  mots_cles_prioritaires: string[];
  sources_exclues: string[];
  max_items_par_rubrique: number;
  updated_at: string;
}

export const RUBRIQUES = [
  { id: 'epr2', nom: 'EPR2' },
  { id: 'ia', nom: 'IA' },
  { id: 'tech', nom: 'Tech' },
  { id: 'dassault', nom: 'Dassault Systèmes' },
  { id: 'airbus', nom: 'Airbus' },
];

export const MAX_ITEMS = { min: 1, max: 10 };

export const PAR_DEFAUT: Config = {
  rubriques_actives: RUBRIQUES.map((r) => r.id),
  mots_cles_prioritaires: [],
  sources_exclues: [],
  max_items_par_rubrique: 5,
  updated_at: '',
};

/** Mistral AI fait partie de la rubrique IA : les réglages enregistrés avant la fusion sont convertis. */
export const FUSIONNEES: Record<string, string> = { mistral: 'ia' };

const textes = (v: unknown, defaut: string[]): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : defaut;

export function normaliserConfig(brut: unknown): Config {
  const c = (typeof brut === 'object' && brut !== null ? brut : {}) as Record<string, unknown>;
  const max = Math.round(Number(c.max_items_par_rubrique));
  return {
    rubriques_actives: [...new Set(textes(c.rubriques_actives, PAR_DEFAUT.rubriques_actives).map((id) => FUSIONNEES[id] ?? id))],
    mots_cles_prioritaires: textes(c.mots_cles_prioritaires, []),
    sources_exclues: textes(c.sources_exclues, []),
    max_items_par_rubrique: max >= MAX_ITEMS.min ? Math.min(max, MAX_ITEMS.max) : PAR_DEFAUT.max_items_par_rubrique,
    updated_at: typeof c.updated_at === 'string' ? c.updated_at : '',
  };
}

/** « https://www.Exemple.com/page » → « exemple.com » ; vide si ce n'est pas un domaine. */
export function domaine(saisie: string): string {
  const d = saisie
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[/?#:].*$/, '');
  return /^[\p{L}\d-]+(\.[\p{L}\d-]+)+$/u.test(d) ? d : '';
}
