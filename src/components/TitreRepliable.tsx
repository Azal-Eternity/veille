import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

interface Props {
  /** Version courte, montrée dans la barre quand le grand titre sort de l'écran. */
  court: string;
  children: ComponentChildren;
}

/** Grand titre qui se replie dans une barre compacte, comme sur iOS. */
export function TitreRepliable({ court, children }: Props): JSX.Element {
  const titre = useRef<HTMLHeadingElement>(null);
  const [replie, setReplie] = useState(false);

  useEffect(() => {
    const el = titre.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => setReplie(!!e && !e.isIntersecting && e.boundingClientRect.top < 0));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      <div class="barre" data-visible={replie} aria-hidden="true">
        {court}
      </div>
      <h1 class="grand-titre" ref={titre}>
        {children}
      </h1>
    </>
  );
}
