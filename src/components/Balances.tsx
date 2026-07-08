import { useMemo } from 'react';
import type { Group } from '../lib/types';
import { formatCents } from '../lib/money';
import { computeBalances, SplitError } from '../lib/split';

/** Vue des soldes : net par personne = payé − dû. Somme == 0. */
export function Balances({ group }: { group: Group }) {
  const { balances, error } = useMemo(() => {
    try {
      return { balances: computeBalances(group), error: null as string | null };
    } catch (err) {
      const msg = err instanceof SplitError ? err.message : 'Erreur de calcul.';
      return { balances: null, error: msg };
    }
  }, [group]);

  return (
    <div className="panel" data-testid="balances">
      <h2>Soldes</h2>

      {error && (
        <div className="error" data-testid="balances-error">
          {error}
        </div>
      )}

      {balances && (
        <div data-testid="balances-list">
          {group.participants.map((p) => {
            const net = balances[p.id] ?? 0;
            const cls = net > 0 ? 'positive' : net < 0 ? 'negative' : 'zero';
            const sign = net > 0 ? '+' : '';
            return (
              <div className="balance-row" key={p.id} data-testid={`balance-row-${p.id}`}>
                <span>{p.name}</span>
                <span className={`amount ${cls}`} data-testid={`balance-amount-${p.id}`}>
                  {sign}
                  {formatCents(net)}
                </span>
              </div>
            );
          })}
          <p className="hint">
            Un solde positif = on vous doit de l'argent. Négatif = vous devez.
          </p>
        </div>
      )}
    </div>
  );
}
