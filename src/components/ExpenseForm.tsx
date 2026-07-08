import { useMemo, useState } from 'react';
import type { Group, ID, SplitMode } from '../lib/types';
import { parseAmountToCents } from '../lib/money';
import { validateExpense } from '../lib/validation';
import { computeShares, SplitError } from '../lib/split';
import { addExpense } from '../store/store';

const MODE_LABELS: Record<SplitMode, string> = {
  equal: 'Égal',
  weighted: 'Pondéré',
  exact: 'Exact',
};

/** Formulaire d'ajout de dépense. */
export function ExpenseForm({ group }: { group: Group }) {
  const [label, setLabel] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [payerId, setPayerId] = useState<ID>(group.participants[0]?.id ?? '');
  const [mode, setMode] = useState<SplitMode>('equal');
  const [included, setIncluded] = useState<Set<ID>>(
    () => new Set(group.participants.map((p) => p.id)),
  );
  const [weights, setWeights] = useState<Record<ID, string>>({});
  const [exact, setExact] = useState<Record<ID, string>>({});
  const [errors, setErrors] = useState<string[]>([]);

  // Le payeur sélectionné peut avoir été retiré du groupe : on retombe sur le 1er.
  const effectivePayer = group.participants.some((p) => p.id === payerId)
    ? payerId
    : group.participants[0]?.id ?? '';

  const includedMembers = useMemo(
    () => group.participants.filter((p) => included.has(p.id)),
    [group.participants, included],
  );

  function toggleIncluded(id: ID) {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function reset() {
    setLabel('');
    setAmountStr('');
    setMode('equal');
    setIncluded(new Set(group.participants.map((p) => p.id)));
    setWeights({});
    setExact({});
    setErrors([]);
  }

  function submit() {
    const nextErrors: string[] = [];
    const amount = parseAmountToCents(amountStr);

    if (amount === null) {
      nextErrors.push('Montant invalide (ex. 12,34).');
    }

    const participantIds = group.participants
      .filter((p) => included.has(p.id))
      .map((p) => p.id);

    const base = validateExpense(
      { label, amount: amount ?? 0, payerId: effectivePayer, participantIds },
      group,
    );
    nextErrors.push(...base.errors);

    if (nextErrors.length > 0 || amount === null) {
      setErrors(nextErrors);
      return;
    }

    // Construit les maps selon le mode et laisse le calcul valider les invariants.
    const weightsMap: Record<ID, number> = {};
    const exactMap: Record<ID, number> = {};
    if (mode === 'weighted') {
      for (const id of participantIds) {
        weightsMap[id] = Number(weights[id] ?? '1') || 0;
      }
    }
    if (mode === 'exact') {
      for (const id of participantIds) {
        const c = parseAmountToCents(exact[id] ?? '');
        exactMap[id] = c ?? -1; // -1 => déclenchera l'erreur de validation
      }
    }

    const expenseInput = {
      label: label.trim(),
      amount,
      payerId: effectivePayer,
      mode,
      participantIds,
      ...(mode === 'weighted' ? { weights: weightsMap } : {}),
      ...(mode === 'exact' ? { exactShares: exactMap } : {}),
    };

    // Vérifie le calcul (ex. somme exacte == total) avant d'enregistrer.
    try {
      computeShares({ ...expenseInput, id: 'preview' }, group);
    } catch (err) {
      if (err instanceof SplitError) {
        setErrors([err.message]);
        return;
      }
      throw err;
    }

    addExpense(expenseInput);
    reset();
  }

  return (
    <div className="panel" data-testid="expense-form">
      <h2>Ajouter une dépense</h2>

      <div className="row">
        <div className="field grow">
          <label htmlFor="expense-label">Libellé</label>
          <input
            id="expense-label"
            type="text"
            data-testid="expense-label-input"
            placeholder="Courses"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="expense-amount">Montant (€)</label>
          <input
            id="expense-amount"
            type="text"
            inputMode="decimal"
            data-testid="expense-amount-input"
            placeholder="12,34"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
          />
        </div>
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <div className="field grow">
          <label htmlFor="expense-payer">Payeur</label>
          <select
            id="expense-payer"
            data-testid="expense-payer-select"
            value={effectivePayer}
            onChange={(e) => setPayerId(e.target.value)}
          >
            {group.participants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field grow">
          <label htmlFor="expense-mode">Mode de partage</label>
          <select
            id="expense-mode"
            data-testid="expense-mode-select"
            value={mode}
            onChange={(e) => setMode(e.target.value as SplitMode)}
          >
            {(Object.keys(MODE_LABELS) as SplitMode[]).map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <label style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
          Participants concernés
        </label>
        <div className="checks" data-testid="expense-participants">
          {group.participants.map((p) => (
            <label className="check" key={p.id} data-testid={`expense-participant-${p.id}`}>
              <input
                type="checkbox"
                data-testid={`expense-participant-toggle-${p.id}`}
                checked={included.has(p.id)}
                onChange={() => toggleIncluded(p.id)}
              />
              {p.name}
              {mode === 'weighted' && included.has(p.id) && (
                <input
                  type="number"
                  min={1}
                  className="weight-input"
                  data-testid={`expense-weight-${p.id}`}
                  aria-label={`Poids de ${p.name}`}
                  value={weights[p.id] ?? '1'}
                  onChange={(e) =>
                    setWeights((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                />
              )}
              {mode === 'exact' && included.has(p.id) && (
                <input
                  type="text"
                  inputMode="decimal"
                  className="weight-input"
                  data-testid={`expense-exact-${p.id}`}
                  aria-label={`Montant exact de ${p.name}`}
                  placeholder="0,00"
                  value={exact[p.id] ?? ''}
                  onChange={(e) =>
                    setExact((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                />
              )}
            </label>
          ))}
        </div>
        {mode === 'weighted' && (
          <p className="hint">Poids entiers (ex. 2 / 1 / 1). Le reste en centimes est réparti au plus fort reste.</p>
        )}
        {mode === 'exact' && (
          <p className="hint">La somme des montants exacts doit être égale au total.</p>
        )}
      </div>

      {errors.length > 0 && (
        <div className="error" data-testid="expense-errors">
          <ul>
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="row" style={{ marginTop: 16 }}>
        <button
          data-testid="add-expense-submit"
          disabled={group.participants.length < 2 || includedMembers.length === 0}
          onClick={submit}
        >
          Ajouter la dépense
        </button>
      </div>
    </div>
  );
}
