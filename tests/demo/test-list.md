# FairShare — Liste des 10 tests de démonstration

> Chaque test est filmé séparément (`videos/test-XX-*.webm`).
> Cible principale : `src/lib/split.ts` (logique pure) + flow UI.

---

## Test 01 — Création de groupe valide (happy path)
**Objectif :** Vérifier qu'un groupe avec ≥ 2 participants se crée sans erreur.
**Actions :** Saisir "Voyage", ajouter Sam, Luc, Martine → Créer.
**Attendu :** Le panneau participants apparaît avec les 3 noms.

---

## Test 02 — Création d'un groupe solo (1 seul participant)
**Objectif :** Vérifier qu'un groupe avec 1 seul participant se crée sans erreur.
**Actions :** Saisir un nom de groupe, 1 seul participant → Créer.
**Attendu :** Le panneau participants apparaît avec le nom unique, aucune erreur.

---

## Test 03 — Dépense partage égal, montant divisible
**Objectif :** Vérifier le partage exact sans reste (3 × 10 € = 30 €).
**Actions :** Créer groupe, ajouter dépense 30 € / 3 personnes (partage égal).
**Attendu :** Soldes : payeur +20 €, les 2 autres −10 € chacun. Somme = 0.

---

## Test 04 — Invariant reste en centimes (1 centime indivisible)
**Objectif :** Vérifier que 100 € ÷ 3 distribue le centime restant de façon déterministe.
**Actions :** Dépense 100 € / 3 personnes (partage égal).
**Attendu :** Luc 33,34 € (ordre alpha), Martine 33,33 €, Sam 33,33 €. Somme = 100 €.

---

## Test 05 — Mode pondéré (poids 2/1/1)
**Objectif :** Vérifier la répartition proportionnelle avec poids entiers.
**Actions :** Dépense 90 € / mode pondéré : Sam×2, Luc×1, Martine×1.
**Attendu :** Sam 45 €, Luc 22,50 €, Martine 22,50 €. Somme = 90 €.

---

## Test 06 — Mode exact valide (somme == total)
**Objectif :** Vérifier qu'un partage exact dont la somme égale le total est accepté.
**Actions :** Dépense 100 € / mode exact : Sam 50 €, Luc 30 €, Martine 20 €.
**Attendu :** Dépense enregistrée, soldes mis à jour.

---

## Test 07 — Mode exact invalide (somme ≠ total)
**Objectif :** Vérifier que la validation rejette une somme exacte incorrecte.
**Actions :** Dépense 100 € / mode exact : Sam 50 €, Luc 30 €, Martine 10 € (total = 90 ≠ 100).
**Attendu :** Message d'erreur "La somme des montants exacts (90) doit être égale au total (100)."

---

## Test 08 — Exclure un participant d'une dépense
**Objectif :** Vérifier qu'une dépense peut ne concerner qu'un sous-ensemble du groupe.
**Actions :** Décocher Martine → dépense 60 € partagée entre Sam et Luc seulement.
**Attendu :** Martine a un solde = 0 sur cette dépense. Sam/Luc se partagent 60 €.

---

## Test 09 — Bouton "Régler les comptes" désactivé sans dépense
**Objectif :** Vérifier l'activation conditionnelle du bouton (règle UI du brief).
**Actions :** Créer un groupe → vérifier bouton désactivé → ajouter une dépense → vérifier bouton actif → cliquer.
**Attendu :** Bouton disabled sans dépense, actif et cliquable après ajout.

---

## Test 10 — Suppression d'une dépense et recalcul en direct
**Objectif :** Vérifier que les soldes se recalculent immédiatement après suppression.
**Actions :** Ajouter 2 dépenses → noter les soldes → supprimer la 2ᵉ → vérifier que les soldes changent.
**Attendu :** Les soldes reviennent à l'état "1 seule dépense". Somme des soldes = 0 à chaque étape.

---

## Récapitulatif

| # | Nom | Type | Invariant vérifié |
|---|-----|------|-------------------|
| 01 | Création groupe valide | Happy path UI | — |
| 02 | Création groupe solo (1 participant) | Happy path UI | — |
| 03 | Partage égal divisible | Logique pure | Σ parts == total |
| 04 | Reste 1 centime (100€ ÷ 3) | Logique pure | Σ parts == total, déterminisme |
| 05 | Mode pondéré 2/1/1 | Logique pure | Σ parts == total |
| 06 | Mode exact valide | Logique pure + UI | Σ exacts == total |
| 07 | Mode exact invalide | Validation | Erreur si Σ ≠ total |
| 08 | Exclure un participant | Logique pure + UI | Σ soldes == 0 |
| 09 | Bouton régler désactivé | Règle UI | Activation conditionnelle |
| 10 | Suppression + recalcul | Réactivité UI | Σ soldes == 0 après recalcul |
