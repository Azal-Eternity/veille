# Registre des sources

Lu par la veille à chaque édition, mis à jour chaque semaine par la tâche « Sources » (`consignes/sources-hebdo.md`). Complète les listes de `consignes/veille.md`, sans les remplacer.

Critères d'une source sûre : éditeur identifié (mentions légales, directeur de publication), articles signés et datés, faits sourcés, corrections publiées, indépendance (pas de contenu sponsorisé déguisé ni de site généré par IA), réputation constatée chez d'autres médias. Une source primaire (entreprise, État, régulateur) est sûre pour ce qu'elle annonce d'elle-même.

## Sources validées

Format : **Nom** (domaine) : rubriques ; ce qu'elle apporte ; pourquoi elle est sûre ; date d'ajout.

- **Les Echos** (lesechos.fr) : toutes ; quotidien économique de référence, souvent premier sur EDF, Dassault Systèmes et Mistral AI ; groupe Les Echos-Le Parisien, rédaction signée, charte de déontologie ; se lit par le relevé de son compte officiel Bluesky (`consignes/veille.md`, section 2) ; 2026-12-14.
- **L'Usine Nouvelle** (usinenouvelle.com) : toutes ; hebdomadaire de l'industrie depuis 1891 : nucléaire, logiciels industriels, IA en usine ; groupe Infopro Digital, articles signés ; se cherche avec `allowed_domains` (usinenouvelle.com, usine-digitale.fr), dates à vérifier ; 2026-12-14.
- **Atlantico** (atlantico.fr) : `ia` ; tribunes et décryptages signés par des spécialistes ; analyses, pas faits bruts : citer le fait seulement s'il est énoncé, sinon le présenter comme une analyse ; 2026-12-14.
- **OUTSCALE** (en.outscale.com, fr.outscale.com, blog.outscale.com) : `dassault` ; communiqués et blog de la marque cloud de Dassault Systèmes (éditeur : OUTSCALE SASU) ; source primaire pour ce qu'elle annonce d'elle-même, à recouper pour toute comparaison avec ses concurrents. La date figure en tête du communiqué (« Paris, December 14, 2026 ») ; la liste des communiqués peut avoir du retard sur la page d'accueil. Le blog est surtout promotionnel : ne citer que des annonces datées. 2026-12-18.
- **Airbus** (airbus.com, aircraft.airbus.com) : `airbus` ; communiqués, « stories » et bilan mensuel des commandes et livraisons ; source primaire pour ce que le groupe annonce de lui-même. L'index de recherche a souvent du retard sur la salle de presse : chercher le titre exact d'une annonce repérée ailleurs. 2026-12-18.
- **Le Journal de l'Aviation** (journal-aviation.com) : `airbus` ; presse professionnelle fondée en 2011 (production, livraisons, fournisseurs) ; filiale du groupe Aerocontact, directeur de la publication nommé, articles datés ; 2026-12-18.
- **Air & Cosmos** (air-cosmos.com) : `airbus` ; magazine spécialisé aéronautique, espace et défense, entretiens de dirigeants ; équipe et rédacteur en chef identifiés ; 2026-12-18.
- **La Tribune** (latribune.fr) : `airbus`, `epr2`, `dassault` ; presse économique, entretiens avec les dirigeants d'Airbus ; propriété du groupe CMA CGM depuis 2023 (prudence sur le transport et la logistique) ; refuse l'outil de recherche : se lit par les reprises. 2026-12-18.
- **FlightGlobal** (flightglobal.com) : `airbus` ; référence internationale (programmes, flottes, essais) ; groupe DVV Media ; 2026-12-18.
- **Aviation Week** (aviationweek.com) : `airbus` ; référence internationale sur les programmes et la production ; groupe Informa, rédaction publiée ; 2026-12-18.
- **Leeham News and Analysis** (leehamnews.com) : `airbus` ; analyses signées sur Airbus, Boeing et leurs fournisseurs ; groupe AIN Media depuis 2025, rédacteur en chef nommé ; distinguer analyse et fait. 2026-12-18.
- **Aerospace Testing International** (aerospacetestinginternational.com) : `airbus` ; essais, certification et numérique en aéronautique ; Mark Allen Group, équipe publiée ; 2026-12-18.
- **CIMdata** (cimdata.com) : `airbus`, `dassault` ; cabinet de conseil et de recherche spécialisé dans le PLM, groupe de travail PLM de l'aéronautique et de la défense ; y lire les annonces, qui reprennent parfois des communiqués d'éditeurs : citer alors l'éditeur. 2026-12-18.
- **DEVELOP3D** (develop3d.com) : `airbus`, `dassault` ; magazine de la conception et de l'ingénierie numériques ; X3DMedia, Londres ; 2026-12-18.

## À manier avec précaution

- **L'Informé** (linforme.com) : `dassault`, `ia`, `epr2` ; média d'enquête économique lancé en 2022, signé, sans publicité, sur abonnement, société des journalistes au capital (34 %). Ses révélations (départs de dirigeants, conflits internes) sont souvent exclusives et payantes : une révélation qu'aucune autre source ni l'entreprise ne confirme porte `"rumeur": true` et le résumé dit « selon L'Informé ». 2026-12-14.
- **La Lettre** (lalettre.fr, ex-La Lettre A, Indigo Publications, depuis 1978) : `epr2`, `dassault`, `ia` ; lettre confidentielle sur les coulisses du pouvoir et des affaires (nominations, départs, tensions internes), indépendante et payante ; le site est fermé aux robots, ses informations se lisent dans les résultats de recherche et sur son compte X (@lalettre_fr). Même règle que L'Informé, avec « selon La Lettre ». 2026-12-14.
- **L'Essentiel de l'Éco** (lessentieldeleco.fr) : `dassault` ; articles signés qui citent leurs sources, mais éditeur peu documenté (adresses et mentions légales incohérentes) : bon pour une analyse de fond, chiffres à recouper avec une autre source. 2026-12-14.
- **Air Journal** (air-journal.fr) : `airbus` ; très réactif et daté, déclare ne pas publier de texte produit par IA, mais erreur de chiffre relevée le 2026-12-16 (« 34 m² » pour l'extension de l'usine de Kinston, contre 365 000 pieds carrés ailleurs) : recouper tout chiffre. 2026-12-18.
- **World Nuclear News** (world-nuclear-news.org) : `epr2` ; dépêches datées sur les réacteurs, décisions d'investissement et chantiers (ex. décision finale d'investissement EPR2, 11 décembre 2026) ; service d'information de la World Nuclear Association, organisme de l'industrie nucléaire, sans charte d'indépendance éditoriale trouvée : bon pour les faits, jamais pour un jugement sur l'énergie nucléaire ; recouper tout chiffre avec EDF ou une source indépendante. 2026-12-20.
- **NucNet** (nucnet.org) : `epr2` ; agence bruxelloise à but non lucratif créée en 1990 avec l'appui de la Société européenne d'énergie nucléaire, qui se dit indépendante et neutre ; couvre coûts, financement et calendrier des EPR2. Éditeur actuel et signatures non vérifiés : recouper avant de citer seule. 2026-12-20.
- **Sfen** (sfen.org, Revue générale nucléaire) : `epr2` ; association (loi de 1901) de la filière nucléaire, décryptages sur le financement et les aides d'État des EPR2 ; comité de rédaction issu de la filière, critiquée comme porte-voix du secteur : ne citer que les faits sourcés, présenter le reste comme une analyse de la filière. 2026-12-20.
- **Connaissance des énergies** (connaissancedesenergies.org) : `epr2` ; dépêches AFP et décryptages datés sur l'énergie et le nucléaire ; mentions légales : directeur de la publication Aurian de Maupeou, rédacteur en chef Maël Dancette, éditeur Selectra (groupe depuis mars 2024, auparavant Alcen), mais Selectra est un comparateur d'offres d'énergie : recouper tout contenu qui touche aux tarifs ou aux offres, citer l'AFP quand c'est une dépêche. 2026-12-27.
- **L'EnerGeek** (lenergeek.com) : `epr2` ; média en ligne sur l'énergie lancé en 2012, reconnu par la CPPAP (service de presse d'intérêt politique et général) ; page « Qui sommes-nous » et page « À propos » citent deux rédacteurs en chef différents et les mentions légales n'ont pas été retrouvées : bon pour un fait sourcé, à recouper avec EDF ou une dépêche avant de le citer seul. 2026-12-27.
- **Zonebourse / MarketScreener** (zonebourse.com, marketscreener.com) : `dassault`, `airbus` ; informations boursières et dépêches reprises ; éditeur Surperformance SAS (Annecy, fondateur Franck Morel, publication déclarée à la CPPAP), politique éditoriale publiée ; beaucoup de dépêches de tiers et de notes d'analystes : citer l'auteur d'origine, présenter un objectif de cours comme l'avis d'un analyste, pas comme un fait. 2026-12-27.
- **Option Finance / AOF** (optionfinance.fr) : `airbus`, `dassault` ; presse financière (cours, résultats, directions financières) ; société éditrice Infofi SAS, directeur de la rédaction et de la publication Jean-Guillaume d'Ornano, rédacteur en chef Ivan Best ; l'actionnariat est contradictoire dans les résultats (Unify Group ou Surperformance) : bon pour les faits datés, recouper tout fait exclusif. 2026-12-27.


## Écartées

Sites à ne pas citer, même s'ils remontent dans les recherches. Format : **Nom** (domaine) : raison ; date.

- Agrégateurs et récapitulatifs automatiques (pages « AI news today », « Product Hunt digest », listes générées) : servent à repérer un sujet, jamais à le citer. 2026-12-14.
- **Digital Engineering 24/7** (digitalengineering247.com) : a cessé de paraître le 1er juillet 2026, le site n'est plus qu'une archive : aucune actualité à en attendre. 2026-12-18.

## Journal des revues

Une ligne par revue hebdomadaire : date, sources ajoutées, déplacées ou écartées.

- 2026-12-14 : création du registre ; Les Echos et L'Usine Nouvelle étendues à toutes les rubriques ; Atlantico ajouté.
- 2026-12-18 : OUTSCALE ajouté comme source primaire de la rubrique `dassault`.
- 2026-12-18 : nouvelle rubrique `airbus` ; dix sources validées (Airbus, presse aéronautique, La Tribune, spécialistes du PLM), Air Journal en précaution, Digital Engineering écarté. À vérifier lors d'une prochaine revue, faute d'éditeur confirmé : Aerobuzz, AeroTime, ENGINEERING.com, PLM & ERP News.
- 2026-12-18 : la rubrique `mistral` rejoint `ia` ; ses sources y sont rattachées.
- 2026-12-18 : accès trouvé pour Les Echos (compte officiel Bluesky) et L'Usine Nouvelle (recherche filtrée par domaine).
- 2026-12-20 : World Nuclear News, NucNet et Sfen ajoutés en précaution pour `epr2` (sources de la filière nucléaire). Maddyness et Sifted (`ia`) non tranchées : éditeur et direction de la publication introuvables ou contradictoires dans les résultats, à revoir. Aucune erreur nouvelle relevée sur les sources validées ; Aerobuzz, AeroTime, ENGINEERING.com et PLM & ERP News toujours à vérifier.
- 2026-12-27 : Connaissance des énergies, L'EnerGeek (`epr2`), Zonebourse et Option Finance (`dassault`, `airbus`) ajoutés en précaution, avec leur règle d'usage. hartpunkt (`airbus`, défense) et Sifted (`ia`) non tranchés : mentions légales et propriétaire introuvables dans les résultats. Aucune erreur nouvelle relevée sur les sources validées ; Aerobuzz, AeroTime, ENGINEERING.com, PLM & ERP News, Maddyness toujours à vérifier.
