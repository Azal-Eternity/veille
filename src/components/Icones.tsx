import type { ComponentChildren, JSX } from 'preact';

interface Props {
  taille?: number;
  plein?: boolean;
}

/** Pictogrammes dessinés sur une grille de 24, trait de 1,5 px à toutes les tailles. */
function Trait({ taille = 24, plein = false, children }: Props & { children: ComponentChildren }): JSX.Element {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill={plein ? 'currentColor' : 'none'}
      stroke="currentColor"
      stroke-width={(1.5 * 24) / taille}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const Atome = (p: Props): JSX.Element => (
  <Trait {...p}>
    <ellipse cx="12" cy="12" rx="9.5" ry="3.7" />
    <ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(60 12 12)" />
    <ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(120 12 12)" />
    <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
  </Trait>
);

export const Puce = (p: Props): JSX.Element => (
  <Trait {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2.5" />
    <rect x="10" y="10" width="4" height="4" rx=".75" />
    <path d="M9.5 6V3M14.5 6V3M9.5 21v-3M14.5 21v-3M6 9.5H3M6 14.5H3M21 9.5h-3M21 14.5h-3" />
  </Trait>
);

export const Telephone = (p: Props): JSX.Element => (
  <Trait {...p}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.75" />
    <path d="M10.75 5.25h2.5M10.5 18.75h3" />
  </Trait>
);

export const Lignes = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M5 7h14M5 12h14M5 17h8" />
  </Trait>
);

export const Journal = (p: Props): JSX.Element => (
  <Trait {...p} plein={false}>
    <rect x="4" y="3.5" width="16" height="17" rx="2.75" />
    <path d="M8 8h8M8 12h8M8 16h4.5" />
  </Trait>
);

export const Boite = (p: Props): JSX.Element => (
  <Trait {...p} plein={false}>
    <rect x="3" y="4" width="18" height="5" rx="1.5" />
    <path d="M4.75 9v8.25A2.75 2.75 0 0 0 7.5 20h9a2.75 2.75 0 0 0 2.75-2.75V9M10 13h4" />
  </Trait>
);

export const Signet = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M6.5 5.75A2.25 2.25 0 0 1 8.75 3.5h6.5a2.25 2.25 0 0 1 2.25 2.25V20.5L12 16.4l-5.5 4.1z" />
  </Trait>
);

export const Curseurs = (p: Props): JSX.Element => (
  <Trait {...p} plein={false}>
    <path d="M4 8h8.25M17.75 8H20M4 16h2.25M11.75 16H20" />
    <circle cx="15" cy="8" r="2.75" />
    <circle cx="9" cy="16" r="2.75" />
  </Trait>
);

export const Sortie = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M8 16 16.5 7.5M9 7.5h7.5V15" />
  </Trait>
);

export const Partage = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M12 14.5v-11M8.25 7 12 3.25 15.75 7M8 10.75H7A2.25 2.25 0 0 0 4.75 13v5.5A2.25 2.25 0 0 0 7 20.75h10a2.25 2.25 0 0 0 2.25-2.25V13A2.25 2.25 0 0 0 17 10.75h-1" />
  </Trait>
);

/** Dassault Systèmes : un volume en 3D. */
export const Cube = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M12 3.25 19.5 7.5v9L12 20.75 4.5 16.5v-9L12 3.25Z" />
    <path d="M4.5 7.5 12 11.75l7.5-4.25M12 11.75v9" />
  </Trait>
);

/** Mistral AI : le vent. */
export const Vent = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M3.5 9h10.75a2.75 2.75 0 1 0-2.75-2.75" />
    <path d="M3.5 13h14.25a2.5 2.5 0 1 1-2.5 2.5" />
    <path d="M3.5 17h6.5" />
  </Trait>
);

/** Airbus : un avion vu de dessus. */
export const Avion = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M12 2.75c-.9 0-1.5 1.1-1.5 2.5V9.5L3.25 14v1.75l7.25-2V18l-2.25 1.75V21L12 20l3.75 1v-1.25L13.5 18v-4.25l7.25 2V14L13.5 9.5V5.25c0-1.4-.6-2.5-1.5-2.5Z" />
  </Trait>
);

export function IconeRubrique({ id, taille = 24 }: { id: string; taille?: number }): JSX.Element {
  if (id === 'epr2') return <Atome taille={taille} />;
  if (id === 'ia') return <Puce taille={taille} />;
  if (id === 'tech') return <Telephone taille={taille} />;
  if (id === 'dassault') return <Cube taille={taille} />;
  if (id === 'mistral') return <Vent taille={taille} />;
  if (id === 'airbus') return <Avion taille={taille} />;
  return <Lignes taille={taille} />;
}

export const Loupe = (p: Props): JSX.Element => (
  <Trait {...p}>
    <circle cx="10.75" cy="10.75" r="6.25" />
    <path d="m15.5 15.5 4.75 4.75" />
  </Trait>
);

export const Croix = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
  </Trait>
);

export const Retour = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
  </Trait>
);

export const Moins = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M6 12h12" />
  </Trait>
);

export const Plus = (p: Props): JSX.Element => (
  <Trait {...p}>
    <path d="M6 12h12M12 6v12" />
  </Trait>
);
