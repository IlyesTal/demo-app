// =============================================================================
// FairShare — logique métier PURE.
//
// Toutes les fonctions ici sont PURES : pas de React, pas de DOM, pas de random,
// pas de Date.now(). Entrées identiques => sorties identiques. C'est LA surface
// de test unitaire principale (Vitest).
//
// RÈGLE D'OR : montants en CENTIMES (entiers). Jamais de float pour l'argent.
// =============================================================================

import type {
  Balances,
  Expense,
  Group,
  ID,
  Participant,
  Shares,
  Transfer,
} from './types';

/** Erreur métier explicite (validations, invariants violés). */
export class SplitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SplitError';
  }
}

/**
 * Comparateur alphabétique DÉTERMINISME sur le nom (indépendant de la locale).
 * Sert à distribuer le reste en centimes de façon reproductible.
 */
function byName(a: Participant, b: Participant): number {
  if (a.name < b.name) return -1;
  if (a.name > b.name) return 1;
  // Tie-break par id pour rester total et déterministe même à noms égaux.
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// -----------------------------------------------------------------------------
// Partage ÉGAL
// -----------------------------------------------------------------------------

/**
 * Partage égal d'un montant entre des membres.
 * base = floor(total / N). Le RESTE en centimes est distribué 1 par 1 aux
 * premiers membres dans l'ordre alphabétique du nom.
 *
 * Invariant : somme des parts == amount, toujours.
 */
export function splitEqual(amount: number, members: Participant[]): Shares {
  assertPositiveAmount(amount);
  if (members.length === 0) {
    throw new SplitError('Partage égal impossible : aucun participant.');
  }

  const n = members.length;
  const base = Math.floor(amount / n);
  let remainder = amount - base * n;

  const sorted = [...members].sort(byName);
  const shares: Shares = {};
  for (const m of sorted) {
    shares[m.id] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
  }
  return shares;
}

// -----------------------------------------------------------------------------
// Partage PONDÉRÉ
// -----------------------------------------------------------------------------

/**
 * Partage pondéré (ex. 2/1/1). Chaque membre reçoit floor(amount * w / W),
 * puis le RESTE en centimes est distribué par la méthode du plus fort reste
 * (largest remainder), tie-break alphabétique par nom.
 *
 * Invariant : somme des parts == amount, toujours.
 */
export function splitWeighted(
  amount: number,
  members: Participant[],
  weights: Record<ID, number>,
): Shares {
  assertPositiveAmount(amount);
  if (members.length === 0) {
    throw new SplitError('Partage pondéré impossible : aucun participant.');
  }

  const totalWeight = members.reduce((acc, m) => acc + (weights[m.id] ?? 0), 0);
  if (totalWeight <= 0) {
    throw new SplitError('Partage pondéré impossible : somme des poids <= 0.');
  }

  // Part de base (floor) + reste fractionnaire mémorisé pour chaque membre.
  const shares: Shares = {};
  let distributed = 0;
  const fractions: { member: Participant; frac: number }[] = [];

  for (const m of members) {
    const w = weights[m.id] ?? 0;
    const exact = (amount * w) / totalWeight;
    const floor = Math.floor(exact);
    shares[m.id] = floor;
    distributed += floor;
    fractions.push({ member: m, frac: exact - floor });
  }

  let remainder = amount - distributed;
  // Trie par reste fractionnaire décroissant, tie-break alphabétique.
  fractions.sort((a, b) => {
    if (b.frac !== a.frac) return b.frac - a.frac;
    return byName(a.member, b.member);
  });
  for (const { member } of fractions) {
    if (remainder <= 0) break;
    shares[member.id] += 1;
    remainder -= 1;
  }
  return shares;
}

// -----------------------------------------------------------------------------
// Partage EXACT
// -----------------------------------------------------------------------------

/**
 * Partage exact : chaque membre a un montant saisi à la main (centimes).
 * La somme des montants DOIT être égale au total, sinon SplitError.
 *
 * Invariant : somme des parts == amount (garanti par validation).
 */
export function splitExact(
  amount: number,
  members: Participant[],
  exactShares: Record<ID, number>,
): Shares {
  assertPositiveAmount(amount);
  if (members.length === 0) {
    throw new SplitError('Partage exact impossible : aucun participant.');
  }

  const shares: Shares = {};
  let sum = 0;
  for (const m of members) {
    const value = exactShares[m.id] ?? 0;
    if (!Number.isInteger(value) || value < 0) {
      throw new SplitError(
        `Montant exact invalide pour ${m.name} : ${value} (attendu un entier >= 0 en centimes).`,
      );
    }
    shares[m.id] = value;
    sum += value;
  }

  if (sum !== amount) {
    throw new SplitError(
      `La somme des montants exacts (${sum}) doit être égale au total (${amount}).`,
    );
  }
  return shares;
}

// -----------------------------------------------------------------------------
// Aiguillage : parts d'une dépense
// -----------------------------------------------------------------------------

/**
 * Calcule les parts d'UNE dépense en résolvant les participants concernés
 * dans le groupe, puis en appliquant le mode de partage.
 */
export function computeShares(expense: Expense, group: Group): Shares {
  const members = resolveMembers(expense.participantIds, group);
  if (members.length === 0) {
    throw new SplitError(
      `La dépense "${expense.label}" n'a aucun participant concerné.`,
    );
  }

  switch (expense.mode) {
    case 'equal':
      return splitEqual(expense.amount, members);
    case 'weighted':
      return splitWeighted(expense.amount, members, expense.weights ?? {});
    case 'exact':
      return splitExact(expense.amount, members, expense.exactShares ?? {});
  }
}

// -----------------------------------------------------------------------------
// Soldes
// -----------------------------------------------------------------------------

/**
 * Solde net de chaque participant du groupe : payé − dû (centimes).
 * Tous les participants du groupe apparaissent, même à 0.
 *
 * Invariant : somme des soldes == 0.
 */
export function computeBalances(group: Group): Balances {
  const balances: Balances = {};
  for (const p of group.participants) balances[p.id] = 0;

  for (const expense of group.expenses) {
    // Le payeur avance la totalité.
    if (balances[expense.payerId] === undefined) {
      throw new SplitError(
        `Payeur inconnu pour la dépense "${expense.label}".`,
      );
    }
    balances[expense.payerId] += expense.amount;

    // Chacun doit sa part.
    const shares = computeShares(expense, group);
    for (const [id, share] of Object.entries(shares)) {
      balances[id] -= share;
    }
  }
  return balances;
}

// -----------------------------------------------------------------------------
// Règlement (settle up) — algo glouton, nb de virements ~minimal
// -----------------------------------------------------------------------------

/**
 * Transforme des soldes en une liste de virements "X doit Y".
 * Approche gloutonne : on apparie le plus gros débiteur au plus gros créditeur.
 * Déterministe (tie-break par id).
 *
 * Invariant : après application, tous les soldes reviennent à 0.
 */
export function settle(balances: Balances): Transfer[] {
  const debtors: { id: ID; amount: number }[] = [];
  const creditors: { id: ID; amount: number }[] = [];

  for (const [id, net] of Object.entries(balances)) {
    if (net < 0) debtors.push({ id, amount: -net });
    else if (net > 0) creditors.push({ id, amount: net });
  }

  // Ordre déterministe : plus gros montant d'abord, tie-break par id.
  const sortDesc = (a: { id: ID; amount: number }, b: { id: ID; amount: number }) =>
    b.amount - a.amount || (a.id < b.id ? -1 : 1);
  debtors.sort(sortDesc);
  creditors.sort(sortDesc);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amount = Math.min(debtor.amount, creditor.amount);

    if (amount > 0) {
      transfers.push({ from: debtor.id, to: creditor.id, amount });
    }
    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }
  return transfers;
}

// -----------------------------------------------------------------------------
// Helpers internes
// -----------------------------------------------------------------------------

function assertPositiveAmount(amount: number): void {
  if (!Number.isInteger(amount)) {
    throw new SplitError(
      `Montant invalide : ${amount} (doit être un entier en centimes).`,
    );
  }
  if (amount <= 0) {
    throw new SplitError(`Montant invalide : ${amount} (doit être > 0).`);
  }
}

/** Résout des ids de participants en objets Participant du groupe. */
function resolveMembers(ids: ID[], group: Group): Participant[] {
  const byId = new Map(group.participants.map((p) => [p.id, p]));
  const members: Participant[] = [];
  for (const id of ids) {
    const p = byId.get(id);
    if (!p) {
      throw new SplitError(`Participant "${id}" absent du groupe.`);
    }
    members.push(p);
  }
  return members;
}
