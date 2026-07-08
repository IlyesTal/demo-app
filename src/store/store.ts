// Store applicatif : état en mémoire + persistance optionnelle localStorage.
// PAS de vraie base. Un seul groupe à la fois (acceptable par le brief).
//
// Le store orchestre l'état ; toute la logique de calcul reste dans src/lib.

import { useSyncExternalStore } from 'react';
import type { Expense, Group, ID, Participant } from '../lib/types';

const STORAGE_KEY = 'fairshare:state:v1';

export interface AppState {
  group: Group | null;
}

// -----------------------------------------------------------------------------
// Cœur du store (observable minimal)
// -----------------------------------------------------------------------------

let state: AppState = loadFromStorage() ?? { group: null };
const listeners = new Set<() => void>();

function emit(): void {
  saveToStorage(state);
  for (const l of listeners) l();
}

function setState(next: AppState): void {
  state = next;
  emit();
}

export function getState(): AppState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// -----------------------------------------------------------------------------
// Persistance localStorage (tolérante : absente côté serveur / tests node)
// -----------------------------------------------------------------------------

function loadFromStorage(): AppState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AppState) : null;
  } catch {
    return null;
  }
}

function saveToStorage(s: AppState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* ignore quota / mode privé */
  }
}

// -----------------------------------------------------------------------------
// Génération d'ids (hors logique pure — non déterministe, ok pour le store)
// -----------------------------------------------------------------------------

let idCounter = 0;
function newId(prefix: string): ID {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

// -----------------------------------------------------------------------------
// Actions
// -----------------------------------------------------------------------------

export function createGroup(name: string, participantNames: string[]): Group {
  const participants: Participant[] = participantNames
    .map((n) => n.trim())
    .filter((n) => n !== '')
    .map((n) => ({ id: newId('p'), name: n }));

  const group: Group = {
    id: newId('g'),
    name: name.trim(),
    participants,
    expenses: [],
  };
  setState({ group });
  return group;
}

export function addParticipant(name: string): void {
  if (!state.group) return;
  const participant: Participant = { id: newId('p'), name: name.trim() };
  setState({
    group: { ...state.group, participants: [...state.group.participants, participant] },
  });
}

export function removeParticipant(id: ID): void {
  if (!state.group) return;
  setState({
    group: {
      ...state.group,
      participants: state.group.participants.filter((p) => p.id !== id),
    },
  });
}

export type ExpenseInput = Omit<Expense, 'id'>;

export function addExpense(input: ExpenseInput): Expense {
  if (!state.group) throw new Error('Aucun groupe actif.');
  const expense: Expense = { ...input, id: newId('e') };
  setState({
    group: { ...state.group, expenses: [...state.group.expenses, expense] },
  });
  return expense;
}

export function removeExpense(id: ID): void {
  if (!state.group) return;
  setState({
    group: {
      ...state.group,
      expenses: state.group.expenses.filter((e) => e.id !== id),
    },
  });
}

export function resetAll(): void {
  setState({ group: null });
}

export function loadGroup(group: Group): void {
  setState({ group });
}

// -----------------------------------------------------------------------------
// Hook React
// -----------------------------------------------------------------------------

export function useStore(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}
