import { useMemo, useState } from 'react';
import type { Group } from '../lib/types';
import { formatCents } from '../lib/money';
import { computeBalances, settle, SplitError } from '../lib/split';

/** "Régler les comptes" : liste de virements. Actif seulement s'il y a >= 1 dépense. */
export function Settlements({ group }: { group: Group }) {
  const [shown, setShown] = useState(false);
  const hasExpenses = group.expenses.length > 0;

  const { transfers, error } = useMemo(() => {
    try {
      const balances = computeBalances(group);
      return { transfers: settle(balances), error: null as string | null };
    } catch (err) {
      const msg = err instanceof SplitError ? err.message : 'Erreur de calcul.';
      return { transfers: null, error: msg };
    }
  }, [group]);

  const nameById = new Map(group.participants.map((p) => [p.id, p.name]));

  return (
    <div className="panel" data-testid="settlements">
      <h2>Régler les comptes</h2>

      <button
        data-testid="settle-button"
        disabled={!hasExpenses}
        onClick={() => setShown(true)}
      >
        Régler les comptes
      </button>
      {!hasExpenses && (
        <p className="hint" data-testid="settle-hint">
          Ajoutez au moins une dépense pour régler les comptes.
        </p>
      )}

      {shown && error && (
        <div className="error" data-testid="settlements-error">
          {error}
        </div>
      )}

      {shown && transfers && (
        <div data-testid="settlements-list" style={{ marginTop: 14 }}>
          {transfers.length === 0 ? (
            <p className="empty" data-testid="settlements-empty">
              Tout est équilibré, aucun virement nécessaire. 🎉
            </p>
          ) : (
            transfers.map((t, i) => (
              <div className="transfer-row" key={i} data-testid={`transfer-row-${i}`}>
                <span>
                  <strong>{nameById.get(t.from) ?? '?'}</strong> doit à{' '}
                  <strong>{nameById.get(t.to) ?? '?'}</strong>
                </span>
                <span className="amount" data-testid={`transfer-amount-${i}`}>
                  {formatCents(t.amount)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
