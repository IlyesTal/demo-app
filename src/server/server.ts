// API Express MINIMALE : de fines enveloppes autour des fonctions pures de
// src/lib/split.ts. Aucune logique métier ici — juste du transport HTTP.
//
// Optionnel pour l'app (le front fonctionne en autonomie via le store), mais
// fournit une surface de test supplémentaire (tests d'intégration de routes).

import express from 'express';
import type { Group } from '../lib/types';
import {
  computeBalances,
  computeShares,
  settle,
  SplitError,
} from '../lib/split';

const app = express();
app.use(express.json());

/** Enrobe un handler pour transformer les SplitError en 400 propres. */
function handle(fn: (req: express.Request, res: express.Response) => void) {
  return (req: express.Request, res: express.Response) => {
    try {
      fn(req, res);
    } catch (err) {
      if (err instanceof SplitError) {
        res.status(400).json({ error: err.message });
      } else {
        res.status(500).json({ error: 'Erreur interne.' });
      }
    }
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// POST /api/shares { expense, group } -> parts d'une dépense
app.post(
  '/api/shares',
  handle((req, res) => {
    const { expense, group } = req.body as { expense: unknown; group: Group };
    res.json({ shares: computeShares(expense as never, group) });
  }),
);

// POST /api/balances { group } -> soldes nets
app.post(
  '/api/balances',
  handle((req, res) => {
    const { group } = req.body as { group: Group };
    res.json({ balances: computeBalances(group) });
  }),
);

// POST /api/settle { group } -> liste de virements
app.post(
  '/api/settle',
  handle((req, res) => {
    const { group } = req.body as { group: Group };
    const balances = computeBalances(group);
    res.json({ transfers: settle(balances) });
  }),
);

const PORT = Number(process.env.PORT ?? 3001);
app.listen(PORT, () => {
  console.log(`FairShare API sur http://localhost:${PORT}`);
});

export { app };
