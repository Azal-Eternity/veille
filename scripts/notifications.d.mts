export interface Cles {
  /** Clés publiques « signature.coffre ». */
  publique: string;
  /** Clés privées, en JSON. */
  privee: string;
}
export function genererCles(): Cles;
export function ouvrir(code: string, privee: string): Promise<string>;
