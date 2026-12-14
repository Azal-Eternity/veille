/** Autre média qui rapporte le même fait. */
export interface Source {
  nom: string;
  url: string;
}

export interface Item {
  titre: string;
  resume: string;
  pourquoi: string;
  importance: number;
  rumeur: boolean;
  source_nom: string;
  source_url: string;
  /** Même fait, autres médias : une info n'apparaît qu'une fois. */
  autres_sources: Source[];
  date_info: string;
}

export interface Rubrique {
  id: string;
  nom: string;
  vide: boolean;
  items: Item[];
}

/** Dernier passage de la tâche planifiée, qu'il ait publié ou non. */
export interface Revue {
  verifiee_at: string;
  resultat: 'publiee' | 'rien';
}

export interface Veille {
  date: string;
  titre: string;
  generated_at: string;
  rubriques: Rubrique[];
  a_retenir: string;
  /** Présent uniquement dans les fichiers d'exemple livrés avec l'app. */
  exemple: boolean;
}
