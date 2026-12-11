import type { JSX } from 'preact';
import type { Onglet } from '../lib/routeur';
import { Boite, Curseurs, Journal, Signet } from './Icones';

const LIENS: { id: Onglet; nom: string; Icone: (p: { taille?: number; plein?: boolean }) => JSX.Element }[] = [
  { id: 'aujourdhui', nom: 'Aujourd’hui', Icone: Journal },
  { id: 'archives', nom: 'Archives', Icone: Boite },
  { id: 'favoris', nom: 'Favoris', Icone: Signet },
  { id: 'reglages', nom: 'Réglages', Icone: Curseurs },
];

export function BarreOnglets({ actif, detail }: { actif: Onglet; detail: boolean }): JSX.Element {
  // Retoucher l'onglet actif remonte en haut, comme dans les apps iOS.
  const remonter = (): void => {
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' });
  };

  return (
    <nav class="onglets" aria-label="Navigation principale">
      {LIENS.map(({ id, nom, Icone }) => (
        <a
          key={id}
          href={`#/${id}`}
          class="onglet"
          aria-current={actif === id ? 'page' : undefined}
          onClick={actif === id && !detail ? remonter : undefined}
        >
          <Icone plein={actif === id} />
          <span>{nom}</span>
        </a>
      ))}
    </nav>
  );
}
