// Types du domaine FairShare.
// RÈGLE D'OR : tout montant est en CENTIMES (entiers). Jamais de float pour l'argent.

export type ID = string;

export type SplitMode = 'equal' | 'weighted' | 'exact';

export interface Participant {
  id: ID;
  name: string;
}

export interface Expense {
  id: ID;
  /** Libellé de la dépense (ex. "Courses"). */
  label: string;
  /** Montant total en centimes. Doit être > 0. */
  amount: number;
  /** id du participant qui a payé. Doit appartenir au groupe. */
  payerId: ID;
  /** Mode de partage. */
  mode: SplitMode;
  /** Participants concernés par la dépense (sous-ensemble du groupe). */
  participantIds: ID[];
  /** Pondérations par participant (mode 'weighted'). Entiers > 0. */
  weights?: Record<ID, number>;
  /** Montants exacts en centimes par participant (mode 'exact'). */
  exactShares?: Record<ID, number>;
}

export interface Group {
  id: ID;
  name: string;
  participants: Participant[];
  expenses: Expense[];
}

/** Une part calculée : combien chaque participant doit pour une dépense. */
export type Shares = Record<ID, number>;

/** Solde net par participant : payé − dû (centimes). Somme == 0. */
export type Balances = Record<ID, number>;

/** Un virement de règlement : `from` doit `amount` centimes à `to`. */
export interface Transfer {
  from: ID;
  to: ID;
  amount: number;
}
