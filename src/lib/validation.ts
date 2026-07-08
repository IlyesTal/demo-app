// Validations métier. Pures, déterministes, réutilisées par l'UI et l'API.
//
// NOTE FORMATION : ces validations couvrent les cas "évidents". Certaines
// règles du brief sont volontairement PARTIELLES ou absentes ici — ce sont
// les "trous" que la session de test ira débusquer. Ne pas tout blinder.

import type { Expense, Group, Participant } from './types';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

function result(errors: string[]): ValidationResult {
  return { ok: errors.length === 0, errors };
}

/**
 * Valide un groupe : nom non vide, >= 1 participant, noms non vides.
 * Un groupe "solo" (1 seul participant) est autorisé.
 * (Le contrôle de doublon de nom est volontairement laissé de côté ici.)
 */
export function validateGroup(name: string, participants: Participant[]): ValidationResult {
  const errors: string[] = [];
  if (name.trim() === '') errors.push('Le nom du groupe est obligatoire.');
  if (participants.length < 1) {
    errors.push('Un groupe doit avoir au moins 1 participant.');
  }
  if (participants.some((p) => p.name.trim() === '')) {
    errors.push('Les noms de participants ne peuvent pas être vides.');
  }
  return result(errors);
}

/**
 * Valide une dépense par rapport à son groupe.
 * Couvre : montant > 0, payeur ∈ groupe, participants ⊆ groupe, >= 1 participant.
 * La validation "somme exacte == total" est portée par splitExact au calcul.
 */
export function validateExpense(
  expense: Pick<Expense, 'label' | 'amount' | 'payerId' | 'participantIds'>,
  group: Group,
): ValidationResult {
  const errors: string[] = [];
  const groupIds = new Set(group.participants.map((p) => p.id));

  if (expense.label.trim() === '') errors.push('Le libellé est obligatoire.');
  if (!Number.isInteger(expense.amount) || expense.amount <= 0) {
    errors.push('Le montant doit être un entier de centimes strictement positif.');
  }
  if (!groupIds.has(expense.payerId)) {
    errors.push('Le payeur doit faire partie du groupe.');
  }
  if (expense.participantIds.length === 0) {
    errors.push('Au moins un participant doit être concerné par la dépense.');
  }
  if (expense.participantIds.some((id) => !groupIds.has(id))) {
    errors.push('Les participants de la dépense doivent appartenir au groupe.');
  }
  return result(errors);
}
