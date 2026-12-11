/** IndexedDB minimal : veilles en cache, favoris, réglages. Tout reste sur l'appareil. */
const NOM = 'veille';
const VERSION = 1;
export type Magasin = 'veilles' | 'favoris' | 'reglages';

let ouverture: Promise<IDBDatabase> | undefined;

function ouvrir(): Promise<IDBDatabase> {
  ouverture ??= new Promise<IDBDatabase>((ok, ko) => {
    const req = indexedDB.open(NOM, VERSION);
    req.onupgradeneeded = () => {
      for (const m of ['veilles', 'favoris', 'reglages']) {
        if (!req.result.objectStoreNames.contains(m)) req.result.createObjectStore(m);
      }
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => {
      ouverture = undefined;
      ko(req.error ?? new Error('IndexedDB indisponible'));
    };
  });
  return ouverture;
}

async function transaction<T>(
  magasin: Magasin,
  mode: IDBTransactionMode,
  action: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await ouvrir();
  return new Promise<T>((ok, ko) => {
    const tx = db.transaction(magasin, mode);
    const req = action(tx.objectStore(magasin));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = () => ko(tx.error ?? new Error('Écriture impossible'));
    tx.onabort = () => ko(tx.error ?? new Error('Écriture interrompue'));
  });
}

export const lire = <T>(m: Magasin, cle: string): Promise<T | undefined> =>
  transaction<T | undefined>(m, 'readonly', (s) => s.get(cle) as IDBRequest<T | undefined>);
export const toutLire = <T>(m: Magasin): Promise<T[]> =>
  transaction<T[]>(m, 'readonly', (s) => s.getAll() as IDBRequest<T[]>);
export const ecrire = (m: Magasin, cle: string, valeur: unknown): Promise<IDBValidKey> =>
  transaction(m, 'readwrite', (s) => s.put(valeur, cle));
export const effacer = (m: Magasin, cle: string): Promise<undefined> =>
  transaction(m, 'readwrite', (s) => s.delete(cle));
