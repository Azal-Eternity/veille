import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Monogramme } from './Monogramme';

interface Props {
  titre: ComponentChildren;
  /** Version courte, montrée dans une barre quand la couverture sort de l'écran. */
  court?: string | undefined;
  /** Remplace l'enseigne, par exemple par un lien de retour. */
  retour?: ComponentChildren;
  /** Une phrase plutôt qu'un titre : corps plus petit. */
  phrase?: boolean;
  children?: ComponentChildren;
}

/** Haut de chaque écran : un plat de reliure vert forêt, le même dans les deux thèmes. */
export function Couverture({ titre, court, retour, phrase = false, children }: Props): JSX.Element {
  const h1 = useRef<HTMLHeadingElement>(null);
  const [replie, setReplie] = useState(false);

  useEffect(() => {
    const el = h1.current;
    if (!el || !court) return undefined;
    const obs = new IntersectionObserver(([e]) => setReplie(!!e && !e.isIntersecting && e.boundingClientRect.top < 0));
    obs.observe(el);
    return () => obs.disconnect();
  }, [court]);

  return (
    <>
      {court && (
        <div class="barre" data-visible={replie} aria-hidden="true">
          {court}
        </div>
      )}
      <header class="couverture">
        <div class="enseigne">
          {retour ?? (
            <span class="enseigne__nom" aria-hidden="true">
              Veille
            </span>
          )}
          <Monogramme hauteur={40} />
        </div>
        <h1 class={phrase ? 'grand-titre grand-titre--phrase' : 'grand-titre'} ref={h1}>
          {titre}
        </h1>
        {children}
      </header>
    </>
  );
}
