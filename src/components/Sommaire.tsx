import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Rubrique } from '../lib/types';

const titre = (i: number): HTMLElement | null => document.getElementById(`rubrique-${i}`);

/** Les rubriques du jour, au bas de la couverture ; la bande reste en haut pendant la lecture. */
export function Sommaire({ rubriques }: { rubriques: Rubrique[] }): JSX.Element | null {
  const [actif, setActif] = useState(0);
  const bande = useRef<HTMLUListElement>(null);
  const n = rubriques.length;

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) if (e.isIntersecting) setActif(Number((e.target as HTMLElement).dataset.rang));
      },
      { rootMargin: '-30% 0px -69% 0px' },
    );
    for (let i = 0; i < n; i++) {
      const section = titre(i)?.closest('section');
      if (section) obs.observe(section);
    }
    return () => obs.disconnect();
  }, [n]);

  useEffect(() => {
    const ul = bande.current;
    const [premier, li] = [ul?.children[0], ul?.children[actif]] as (HTMLElement | undefined)[];
    if (ul && premier && li) ul.scrollTo({ left: li.offsetLeft - premier.offsetLeft, behavior: 'smooth' });
  }, [actif]);

  if (n < 2) return null;
  return (
    <nav class="sommaire" aria-label="Rubriques">
      <ul ref={bande}>
        {rubriques.map((r, i) => (
          <li key={r.id || i}>
            <button
              type="button"
              aria-current={actif === i ? 'true' : undefined}
              onClick={() => {
                const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
                titre(i)?.focus({ preventScroll: true });
                titre(i)?.scrollIntoView({ behavior: calme ? 'auto' : 'smooth' });
              }}
            >
              {r.nom}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
