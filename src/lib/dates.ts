const jourLocal = (iso: string): Date => new Date(`${iso}T12:00:00`);
const majuscule = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const nomDuJour = (iso: string): string =>
  majuscule(new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(jourLocal(iso)));

/** « 1er décembre », « 11 décembre » */
export function jourEtMois(iso: string): string {
  const d = jourLocal(iso);
  const mois = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(d);
  return `${d.getDate() === 1 ? '1er' : d.getDate()} ${mois}`;
}

export const dateCourte = (iso: string): string =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(jourLocal(iso));

export const heure = (iso: string): string =>
  new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export function aujourdhui(): string {
  const d = new Date();
  const deux = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

export const salutation = (h = new Date().getHours()): string => (h >= 5 && h < 18 ? 'Bonjour' : 'Bonsoir');

export function ilYA(instant: number, maintenant: number): string {
  const min = Math.floor((maintenant - instant) / 60_000);
  if (min < 1) return 'à l’instant';
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.floor(h / 24);
  return `il y a ${j} jour${j > 1 ? 's' : ''}`;
}

/** « Décembre 2026 » */
export const moisEtAnnee = (iso: string): string =>
  majuscule(new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(jourLocal(iso)));

export const dateLongue = (iso: string): string =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    jourLocal(iso),
  );

/** « aujourd’hui à 20:03 », « hier à 07:02 », « le jeudi 10 décembre à 14:01 » */
export function quand(instant: string, maintenant = new Date()): string {
  const d = new Date(instant);
  const jour = (x: Date): number => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const ecart = Math.round((jour(maintenant) - jour(d)) / 864e5);
  const date =
    ecart === 0
      ? 'aujourd’hui'
      : ecart === 1
        ? 'hier'
        : `le ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)}`;
  return `${date} à ${heure(instant)}`;
}
