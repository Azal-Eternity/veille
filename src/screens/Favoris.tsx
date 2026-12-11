import type { JSX } from 'preact';
import { CarteActu } from '../components/CarteActu';
import { Signet } from '../components/Icones';
import { TitreRepliable } from '../components/TitreRepliable';
import type { Favoris as DonneesFavoris } from '../lib/useFavoris';

interface Props {
  favoris: DonneesFavoris;
  notifier: (texte: string, annuler?: () => void) => void;
}

export function Favoris({ favoris, notifier }: Props): JSX.Element {
  return (
    <main class="ecran">
      <TitreRepliable court="Favoris">Favoris</TitreRepliable>
      {favoris.favoris.length === 0 ? (
        <div class="rien">
          <Signet taille={32} />
          <p>Touche le signet d’une actu pour la retrouver ici, même hors ligne.</p>
        </div>
      ) : (
        <div class="liste-favoris">
          {favoris.favoris.map((f, i) => (
            <CarteActu
              key={f.item.source_url}
              item={f.item}
              une={false}
              rang={i}
              favori
              onFavori={() => {
                favoris.basculer(f.item, f.rubrique);
                notifier('Retiré des favoris', () => favoris.remettre(f));
              }}
            />
          ))}
        </div>
      )}
    </main>
  );
}
