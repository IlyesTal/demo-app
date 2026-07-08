// Jeu de données de démo (optionnel). Montants en centimes.
// Utile pour lancer une démo rapide sans tout ressaisir.

import type { Group } from './types';

export function makeSeedGroup(): Group {
  const alice = { id: 'p_alice', name: 'Alice' };
  const bob = { id: 'p_bob', name: 'Bob' };
  const chloe = { id: 'p_chloe', name: 'Chloé' };

  return {
    id: 'g_seed',
    name: 'Week-end à la mer',
    participants: [alice, bob, chloe],
    expenses: [
      {
        id: 'e_courses',
        label: 'Courses',
        amount: 6000, // 60,00 €
        payerId: alice.id,
        mode: 'equal',
        participantIds: [alice.id, bob.id, chloe.id],
      },
      {
        id: 'e_essence',
        label: 'Essence',
        amount: 4500, // 45,00 €
        payerId: bob.id,
        mode: 'equal',
        participantIds: [alice.id, bob.id, chloe.id],
      },
      {
        id: 'e_resto',
        label: 'Restaurant',
        amount: 8900, // 89,00 €
        payerId: chloe.id,
        mode: 'weighted',
        participantIds: [alice.id, bob.id, chloe.id],
        weights: { p_alice: 2, p_bob: 1, p_chloe: 1 },
      },
    ],
  };
}
