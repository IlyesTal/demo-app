import type { Group } from '../lib/types';
import { formatCents } from '../lib/money';
import { removeExpense } from '../store/store';

const MODE_LABELS: Record<string, string> = {
  equal: 'Égal',
  weighted: 'Pondéré',
  exact: 'Exact',
};

/** Liste des dépenses du groupe. */
export function ExpenseList({ group }: { group: Group }) {
  const nameById = new Map(group.participants.map((p) => [p.id, p.name]));
  const total = group.expenses.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="panel" data-testid="expense-list">
      <h2>Dépenses</h2>

      {group.expenses.length === 0 ? (
        <p className="empty" data-testid="expenses-empty">
          Aucune dépense pour l'instant. Ajoutez-en une pour voir les soldes.
        </p>
      ) : (
        <>
          <p className="summary-total" data-testid="expenses-total">
            Total dépensé : <span className="amount">{formatCents(total)}</span>
          </p>
          <ul className="list">
            {group.expenses.map((e) => (
              <li key={e.id} data-testid={`expense-item-${e.id}`}>
                <div className="expense-main">
                  <span className="expense-label" data-testid={`expense-item-label-${e.id}`}>
                    {e.label}
                  </span>
                  <span className="expense-meta">
                    Payé par {nameById.get(e.payerId) ?? '?'} · {MODE_LABELS[e.mode]} ·{' '}
                    {e.participantIds.length} participant(s)
                  </span>
                </div>
                <span className="amount" data-testid={`expense-item-amount-${e.id}`}>
                  {formatCents(e.amount)}
                </span>
                <button
                  className="link"
                  data-testid={`remove-expense-${e.id}`}
                  aria-label={`Supprimer ${e.label}`}
                  onClick={() => removeExpense(e.id)}
                >
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
