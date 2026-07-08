# 💸 FairShare

Petite web app de partage de dépenses entre amis (type Tricount), support d'une
session de formation sur **les tests avec Claude Code**.

L'app n'est pas la finalité : elle offre une **bonne surface de test** —
logique métier pure à cas limites (unitaire, Vitest) + un flow UI réel
(E2E, Playwright). Le harness de test est **pré-configuré mais vide** : les tests
sont à écrire pendant la session.

## Stack

- **Front** : Vite + React + TypeScript
- **API** (optionnelle) : Express minimal en TypeScript, fines enveloppes autour
  des fonctions pures
- **Store** : en mémoire + persistance localStorage. Pas de vraie base.
- **Tests** : Vitest (unitaire) + Playwright (E2E) — configs prêtes, dossiers vides.

## Démarrage

```bash
npm install
npm run dev          # front sur http://localhost:5173
```

API optionnelle (surface de test supplémentaire) :

```bash
npm run server       # API sur http://localhost:3001
```

## Commandes

| Commande               | Rôle                                             |
| ---------------------- | ------------------------------------------------ |
| `npm run dev`          | Lance le front (Vite)                            |
| `npm run server`       | Lance l'API Express                              |
| `npm run build`        | Typecheck + build de production                  |
| `npm run typecheck`    | Vérification TypeScript sans émettre             |
| `npm test`             | Tests unitaires Vitest (une passe)               |
| `npm run test:watch`   | Vitest en watch                                  |
| `npm run test:e2e`     | Tests E2E Playwright                             |
| `npm run test:e2e:ui`  | Playwright en mode UI                            |

> Première utilisation de Playwright : `npx playwright install` pour récupérer
> les navigateurs.

## Architecture & règle d'or de testabilité

- **Toute la logique métier est PURE** et vit dans `src/lib/` — sans React ni DOM,
  déterministe (pas de `random`, pas de `Date.now()`).
  - `src/lib/split.ts` — partages (égal / pondéré / exact), soldes, règlement.
  - `src/lib/money.ts` — conversions centimes ⇄ euros.
  - `src/lib/validation.ts` — validations métier.
- **Les montants sont toujours en CENTIMES** (entiers). Jamais de float pour l'argent.
- Les routes API (`src/server/server.ts`) et l'UI ne font qu'appeler ces fonctions.
- **`data-testid` stables** sur tous les éléments interactifs (attribut par défaut
  de Playwright / Playwright MCP).

## Fonctionnalités

1. Créer un groupe et y ajouter des participants (≥ 2).
2. Ajouter une dépense : libellé, montant, payeur, mode de partage, participants.
3. Trois modes de partage :
   - **Égal** : `total / N`. Le reste en centimes est réparti de façon déterministe
     (ordre alphabétique). Invariant : `somme des parts == total`.
   - **Pondéré** : parts entières (ex. 2/1/1). Reste réparti au plus fort reste.
   - **Exact** : montants saisis à la main ; doivent sommer au total (validation).
4. Exclure un participant d'une dépense donnée.
5. Vue **Soldes** : net par personne = payé − dû. Invariant : `somme des soldes == 0`.
6. **Régler les comptes** : liste de virements (algo glouton). Le bouton n'est actif
   que s'il existe au moins une dépense ; les soldes se recalculent en direct.

## Où écrire les tests

- **Unitaire** → `tests/unit/` (cible : `src/lib/split.ts`).
- **E2E** → `tests/e2e/` (flow : créer groupe → participants → dépense → soldes → régler).

Un bouton **« Charger la démo »** (données de seed) est disponible sur l'écran
d'accueil pour explorer l'app rapidement.

## Hors périmètre

Pas d'auth, pas de vraie base, pas de multi-devise, pas de paiement réel, pas de
temps réel, pas d'i18n. Devise unique (€). Un seul groupe à la fois.
