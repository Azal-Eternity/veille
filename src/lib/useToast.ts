import { useCallback, useEffect, useState } from 'preact/hooks';

export interface Toast {
  id: number;
  texte: string;
  annuler: (() => void) | undefined;
}

export function useToast(): { toast: Toast | null; notifier: (t: string, annuler?: () => void) => void; fermer: () => void } {
  const [toast, setToast] = useState<Toast | null>(null);
  const notifier = useCallback(
    (texte: string, annuler?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, texte, annuler })),
    [],
  );
  const fermer = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(fermer, toast.annuler ? 6000 : 3000);
    return () => clearTimeout(id);
  }, [toast, fermer]);
  return { toast, notifier, fermer };
}
