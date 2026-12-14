import type { Veille } from './types';

export interface Resultat {
  date: string;
  rubrique: string;
  titre: string;
  extrait: string;
}

/** Minuscules sans accents, caractère pour caractère : les positions restent celles du texte d'origine. */
export const simplifier = (s: string): string =>
  s
    .split('')
    .map((c) => (c === ' ' || c === ' ' ? ' ' : c === '’' ? "'" : (c.normalize('NFD')[0] ?? c)))
    .join('')
    .toLowerCase();

export const motsDe = (requete: string): string[] => simplifier(requete).split(/\s+/).filter(Boolean);

const LIMITE = 100;

/** Toutes les actus contenant tous les mots, la plus récente d'abord. */
export function chercher(veilles: Veille[], requete: string): Resultat[] {
  const mots = motsDe(requete);
  if (mots.length === 0) return [];
  const contient = (...textes: string[]): boolean => {
    const t = simplifier(textes.join(' \n '));
    return mots.every((m) => t.includes(m));
  };
  const resultats: Resultat[] = [];
  for (const v of [...veilles].sort((a, b) => b.date.localeCompare(a.date))) {
    if (v.a_retenir && contient(v.a_retenir)) {
      resultats.push({ date: v.date, rubrique: 'À retenir', titre: v.a_retenir, extrait: '' });
    }
    for (const r of v.rubriques) {
      for (const i of r.items) {
        if (contient(i.titre, i.resume, i.pourquoi, i.source_nom, ...i.autres_sources.map((s) => s.nom), r.nom)) {
          resultats.push({ date: v.date, rubrique: r.nom, titre: i.titre, extrait: i.resume });
        }
      }
    }
    if (resultats.length >= LIMITE) return resultats.slice(0, LIMITE);
  }
  return resultats;
}

/** Découpe un texte en morceaux, trouvés ou non, pour le surlignage. */
export function decouper(texte: string, mots: string[]): { texte: string; trouve: boolean }[] {
  const simple = simplifier(texte);
  const marques = new Array<boolean>(texte.length).fill(false);
  for (const m of mots) {
    for (let i = simple.indexOf(m); i !== -1; i = simple.indexOf(m, i + m.length)) marques.fill(true, i, i + m.length);
  }
  const morceaux: { texte: string; trouve: boolean }[] = [];
  for (let i = 0; i < texte.length; i++) {
    const trouve = marques[i] === true;
    const dernier = morceaux.at(-1);
    if (dernier?.trouve === trouve) dernier.texte += texte[i];
    else morceaux.push({ texte: texte[i] ?? '', trouve });
  }
  return morceaux;
}
