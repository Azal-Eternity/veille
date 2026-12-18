# Veille

Application web installable (PWA) qui affiche chaque matin une veille d'actualités : EPR2, IA (avec Mistral AI), tech grand public, Dassault Systèmes et Airbus.
Une tâche Claude planifiée écrit la veille en JSON dans ce dépôt ; l'app la lit. **Coût : 0 €**, sans serveur ni service tiers.

## Mise en ligne, pas à pas

Le dépôt doit être **public** : c'est la condition de la gratuité de GitHub Pages. Tout ce qu'il contient est donc visible de tous, y compris les mots-clés de `config/config.json`.

1. **Créer le dépôt** `veille`, public et vide, sur [github.com/new](https://github.com/new).
2. **Envoyer le code**, depuis ce dossier :
   ```powershell
   git remote add origin https://github.com/<compte>/veille.git
   git push -u origin main
   ```
3. **Activer Pages** : dans le dépôt, *Settings → Pages → Build and deployment → Source : **GitHub Actions***.
4. **Lancer le premier déploiement** : onglet *Actions → Déployer → Run workflow*.
5. Au bout d'une à deux minutes, l'app est sur `https://<compte>.github.io/veille/`.

Ensuite, tout est automatique : chaque push sur `main` republie le site. L'adresse suit le nom du dépôt, sans rien à modifier.

## Relier l'app à la veille : le jeton GitHub

L'écran *Réglages* écrit `config/config.json` dans ce dépôt. Il lui faut un jeton limité à ce seul dépôt.

1. Ouvre [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) (*Fine-grained token*).
2. **Token name** : `Veille`. **Expiration** : à ton choix ; à l'échéance, il suffira d'en coller un nouveau.
3. **Repository access** : *Only select repositories*, puis **uniquement** `veille`.
4. **Permissions → Repository permissions → Contents : Read and write**. Rien d'autre.
5. *Generate token*, puis copie le jeton (`github_pat_…`).
6. Dans l'app : *Réglages → Connexion GitHub*, colle le jeton, *Enregistrer*.

Le jeton reste sur l'appareil (IndexedDB) ; il n'est envoyé qu'à `api.github.com`. *Oublier le jeton* l'efface.

> **À savoir :** tous les sites GitHub Pages d'un même compte partagent la même origine (`<compte>.github.io`). Une autre page publiée sur ce compte pourrait donc lire le stockage de l'app. N'y publie que du code de confiance.

## Installer l'app

**iPhone (Safari)** : ouvre l'adresse, touche *Partager*, puis *Sur l'écran d'accueil*, et *Ajouter*.

**Android (Chrome)** : ouvre l'adresse, puis touche *Installer* dans la bannière, ou menu *⋮ → Installer l'application*.

Sur iPhone, l'app installée a son propre stockage : installe-la d'abord, puis colle le jeton **dans l'app installée**.

## Contrat de données

La tâche planifiée écrit dans `data/` et lit `config/config.json`. Le build copie ces deux dossiers tels quels et ne les modifie jamais.

| Fichier | Contenu | Écrit par |
|---|---|---|
| `data/latest.json` | Dernière édition du jour | la tâche |
| `data/archive/AAAA-MM-JJ.json` | Une veille par jour ; les éditions de 14 h et 20 h remplacent celle du matin | la tâche |
| `data/index.json` | Dates disponibles, la plus récente d'abord : `["2026-12-11", …]` | la tâche |
| `config/config.json` | Préférences | l'app |

### Une veille

```json
{
  "schema_version": 1,
  "date": "2026-12-11",
  "titre": "Veille du vendredi 11 décembre 2026",
  "generated_at": "2026-12-11T06:00:00Z",
  "rubriques": [
    {
      "id": "epr2",
      "emoji": "⚛️",
      "nom": "EPR2",
      "vide": false,
      "items": [
        {
          "titre": "Titre de l'actu",
          "resume": "Phrase de 20 mots max.",
          "pourquoi": "Pourquoi ça compte, une phrase.",
          "importance": 1,
          "rumeur": false,
          "source_nom": "EDF",
          "source_url": "https://…",
          "autres_sources": [{ "nom": "Les Echos", "url": "https://…" }],
          "date_info": "2026-12-10"
        }
      ]
    }
  ],
  "a_retenir": "L'info la plus importante du jour en une phrase."
}
```

- `id` : `epr2`, `ia`, `tech`, `dassault` (Dassault Systèmes) ou `airbus` (Airbus). Les anciennes veilles ont une rubrique `mistral` : l'app la range dans `ia`. Une autre rubrique s'affiche aussi, avec un pictogramme neutre.
- `importance` : **1 = la plus importante**. Les actus sont triées dans cet ordre ; la première est mise en avant.
- `source_url` : en `http(s)`, et **unique par actu** : c'est la clé des favoris.
- `autres_sources` (facultatif, quatre au plus) : les autres médias qui rapportent le même fait. Une info n'apparaît qu'une fois ; l'app affiche « Aussi chez … » avec un lien par média. Aucun lien ne sert deux fois.
- Un champ manquant, une rubrique vide ou une `schema_version` inconnue ne bloquent pas l'affichage.
- `"exemple": true` ne figure que dans les trois veilles d'exemple livrées ici ; la tâche ne doit pas l'écrire.

`data/verification.json` note le dernier passage de la tâche : `{ "schema_version": 1, "verifiee_at": "<ISO 8601>", "resultat": "publiee" | "rien", "recherches": <nombre> }`. Quand une édition ne trouve rien de neuf, `node scripts/publier.mjs --rien-de-neuf --pousser` le met à jour, et l'app affiche « Revue à … : rien de neuf ».

### La configuration

```json
{
  "schema_version": 1,
  "rubriques_actives": ["epr2", "ia", "tech", "dassault", "airbus"],
  "mots_cles_prioritaires": ["Penly", "Mistral"],
  "sources_exclues": ["exemple.com"],
  "max_items_par_rubrique": 5,
  "updated_at": "2026-12-11T05:00:00Z"
}
```

L'app et la tâche écrivent dans la même branche : la tâche doit faire `git pull --rebase` avant de pousser.
Pour que son commit déclenche le déploiement, il ne doit pas être poussé avec le `GITHUB_TOKEN` d'une GitHub Action.

## Développement

Node 22 ou plus récent.

| Commande | Effet |
|---|---|
| `npm install` | Installe les dépendances |
| `npm run dev` | Serveur local : <http://localhost:5173/veille/> |
| `npm run build` | Vérifie les types, puis construit `dist/` |
| `npm run lint` | ESLint |
| `npm test` | Tests Playwright : iPhone 15 et Pixel 8, clair et sombre (Chrome requis) |
| `npx playwright install webkit`, puis `$env:MOTEUR='webkit'; npm test` | Les mêmes tests iPhone, avec le moteur de Safari |
| `npm run captures` | Captures de l'accueil dans `captures/` (serveur local lancé) |
| `npm run icones` | Régénère les icônes et les écrans de démarrage |

```
src/        l'app : screens/ (écrans), components/, lib/ (données), styles/, fonts/
public/     icônes, écrans de démarrage, thème
data/       veilles, écrites par la tâche
config/     préférences, écrites par l'app
consignes/  consignes des tâches planifiées : veille.md (chaque édition), sources-hebdo.md (revue des sources du dimanche), sources.md (registre des sources)
scripts/    icônes, captures, publier.mjs (publie la veille), notifications.mjs (prévient les appareils), echos.mjs (relève les titres des Echos)
tests/      tests Playwright et données figées
```

## Les Echos et L'Usine Nouvelle

Les deux sites refusent les robots, et ce refus est respecté.

- **Les Echos** : le workflow *Relever Les Echos* lit chaque heure, en journée, les titres publiés par le journal sur son [compte officiel Bluesky](https://bsky.app/profile/lesechosfr.bsky.social), par l'API publique et gratuite. Il garde 7 jours d'articles liés aux rubriques dans `echos.json`, sur la branche `sources`, remplacée à chaque relevé. Aucun déploiement ni notification.
- **L'Usine Nouvelle** : la tâche planifiée la cherche avec l'outil de recherche de Claude, filtré sur ses deux sites.

## Notifications

Quand une nouvelle veille est mise en ligne, le workflow *Déployer* prévient les appareils inscrits, par les serveurs de notification d'Apple ou de Google. C'est gratuit, sans service à ouvrir.

1. Sur le PC, une seule fois : `node scripts/notifications.mjs cles`. La commande crée les clés et les confie à GitHub (secret `NOTIFICATIONS_CLES`, variable `NOTIFICATIONS_PUBLIQUE`).
2. Sur le téléphone, dans l'app **installée** : *Réglages → Notifications → Me prévenir*.
3. Avec un jeton GitHub, l'appareil s'inscrit seul. Sans jeton, l'app donne un code `<id>:<code>` à ajouter dans `config/appareils.json` : `{ "schema_version": 1, "appareils": { "<id>": "<code>" } }`.

Les inscriptions sont chiffrées, car le dépôt est public : seul le workflow peut les lire.
Pour un essai : *Actions → Déployer → Run workflow*, en cochant *Envoyer une notification d'essai*.

## Licences

Polices [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), [Jost](https://github.com/indestructible-type/Jost) et Italiana, sous licence OFL (textes dans `src/fonts/`).
Le monogramme AE et l'identité AZAL ETERNITY restent la propriété de la marque.
