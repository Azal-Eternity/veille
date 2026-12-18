---
name: Veille
description: Une veille d'actualités reliée comme un carnet de la maison AZAL ETERNITY.
colors:
  foret: "#1F3830"
  foret-profonde: "#152722"
  or: "#B8A369"
  or-doux: "#C9B888"
  or-texte-clair: "#776633"
  creme: "#EAE0C8"
  fond-creme: "#FBF9F4"
  fond-creme-alt: "#F3EEE1"
  encre: "#0A0A0A"
  second-clair: "#5C5C54"
  second-sombre: "#A8B0A9"
typography:
  display: { fontFamily: "Cormorant Garamond", fontSize: "4rem", fontWeight: 400, lineHeight: 0.98 }
  headline: { fontFamily: "Cormorant Garamond", fontSize: "2.5rem", fontWeight: 400, lineHeight: 1.08 }
  title: { fontFamily: "Cormorant Garamond", fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.16 }
  quote: { fontFamily: "Cormorant Garamond", fontStyle: italic, fontSize: "1.625rem", fontWeight: 400, lineHeight: 1.24 }
  body: { fontFamily: "Jost", fontSize: "1.0625rem", fontWeight: 400, lineHeight: 1.55 }
  label: { fontFamily: "Jost", fontSize: "0.78rem", fontWeight: 400, letterSpacing: "0.14em" }
  enseigne: { fontFamily: "Italiana", fontSize: "1.25rem", letterSpacing: "0.34em" }
rounded: { none: "0px" }
spacing: { marge: "24px", entree: "28px", section: "88px" }
---

# Design System : Veille

## Overview

**L'image directrice : un carnet relié.** La reliure est vert forêt, dorée au filet ; les pages sont crème le jour, forêt profonde la nuit. Tout ce qui encadre (couverture, sommaire, onglets, messages) appartient à la reliure et garde ses couleurs dans les deux thèmes. Tout ce qui se lit appartient à la page et reste calme.

La charte fait autorité : `design-reference/design-system.md` de la boutique AZAL ETERNITY.

## Colors

- **Or** : seule couleur vive. Filets, élément actif, action. Jamais de bleu, de rouge ni de vert ajouté ; une erreur se lit au poids et au filet.
- **Or texte** (`#776633`) : l'or de la charte ne fait que 2,4:1 sur crème. Tout texte ou pictogramme doré posé sur crème prend cette nuance (5,3:1).
- Les jetons sont dans `src/styles/base.css`, en `light-dark()`. Un élément de la reliure se déclare en `color-scheme: dark` et reçoit seul les bonnes encres.

## Typography

- **Cormorant Garamond** porte l'émotion : dates, titres, citations en italique doré.
- **Jost** porte le reste, jamais en gras ; capitales espacées pour les sources, le sommaire et les boutons.
- **Italiana** ne sert qu'à l'enseigne.
- Chiffres alignés partout : les chiffres elzéviriens feraient lire « EPR₂ ».

## Layout

Une colonne de 680 px au plus, marges de 24 px. La couverture et le sommaire débordent jusqu'aux bords. Le sommaire reste en haut pendant la lecture et dit dans quelle rubrique on se trouve.

## Elevation & Depth

Aucune ombre sur la page : la profondeur vient du passage de la reliure à la page. Seuls les messages flottants portent une ombre douce.

## Shapes

Angles droits, filets d'un pixel. Seul l'interrupteur est arrondi, parce que c'est ainsi qu'on le reconnaît.

## Components

- **Couverture** : enseigne à gauche (ou retour), monogramme AE à droite, grand titre, puis filet d'or.
- **Actu** : une entrée entre deux filets, sans cadre. La première de chaque rubrique est plus grande.
- **Bouton** : aplat d'or, texte forêt, capitales espacées. Inactif : filet et texte secondaire.
- **Mouvement** : `cubic-bezier(0.16, 1, 0.3, 1)`, 400 ms. Un seul geste d'auteur : le filet d'or qui se trace sous la couverture.

## Do's and Don'ts

- Garder le monogramme dans ses proportions et sa couleur or.
- Un seul aplat d'or par écran.
- Ne pas revenir aux cartes arrondies ni aux ombres.
- Ne pas ajouter de police, de dégradé ou de couleur hors charte.
