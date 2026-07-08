import { useState } from 'react';
import type { Group } from '../lib/types';
import { validateGroup } from '../lib/validation';
import {
  addParticipant,
  createGroup,
  removeParticipant,
  resetAll,
} from '../store/store';

/** Écran de création de groupe (quand aucun groupe n'existe encore). */
export function CreateGroup() {
  const [name, setName] = useState('');
  const [names, setNames] = useState<string[]>(['', '']);
  const [errors, setErrors] = useState<string[]>([]);

  function updateName(i: number, value: string) {
    setNames((prev) => prev.map((n, idx) => (idx === i ? value : n)));
  }

  function submit() {
    const participants = names
      .map((n, i) => ({ id: `tmp_${i}`, name: n }))
      .filter((p) => p.name.trim() !== '');
    const res = validateGroup(name, participants);
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors([]);
    createGroup(name, names);
  }

  return (
    <div className="panel" data-testid="create-group">
      <h2>Créer un groupe</h2>
      <div className="field grow">
        <label htmlFor="group-name">Nom du groupe</label>
        <input
          id="group-name"
          type="text"
          data-testid="group-name-input"
          placeholder="Week-end à la mer"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div style={{ marginTop: 14 }}>
        <label style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
          Participants (≥ 2)
        </label>
        {names.map((n, i) => (
          <div className="row" key={i} style={{ marginTop: 8 }}>
            <div className="field grow">
              <input
                type="text"
                data-testid={`participant-input-${i}`}
                placeholder={`Participant ${i + 1}`}
                value={n}
                onChange={(e) => updateName(i, e.target.value)}
              />
            </div>
          </div>
        ))}
        <button
          className="secondary"
          data-testid="add-participant-field"
          style={{ marginTop: 10 }}
          onClick={() => setNames((prev) => [...prev, ''])}
        >
          + Ajouter un participant
        </button>
      </div>

      {errors.length > 0 && (
        <div className="error" data-testid="group-errors">
          <strong>Impossible de créer le groupe :</strong>
          <ul>
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="row" style={{ marginTop: 16 }}>
        <button data-testid="create-group-submit" onClick={submit}>
          Créer le groupe
        </button>
      </div>
    </div>
  );
}

/** Panneau de gestion des participants d'un groupe existant. */
export function ParticipantsPanel({ group }: { group: Group }) {
  const [newName, setNewName] = useState('');

  function add() {
    if (newName.trim() === '') return;
    addParticipant(newName);
    setNewName('');
  }

  return (
    <div className="panel" data-testid="participants-panel">
      <div className="app-header">
        <h2 style={{ margin: 0 }}>Participants — {group.name}</h2>
        <button
          className="link"
          data-testid="reset-group"
          onClick={() => {
            if (confirm('Réinitialiser tout le groupe ?')) resetAll();
          }}
        >
          Réinitialiser
        </button>
      </div>

      <div className="chips" data-testid="participants-list">
        {group.participants.map((p) => (
          <span className="chip" key={p.id} data-testid={`participant-chip-${p.id}`}>
            {p.name}
            <button
              className="link"
              data-testid={`remove-participant-${p.id}`}
              aria-label={`Retirer ${p.name}`}
              onClick={() => removeParticipant(p.id)}
            >
              ✕
            </button>
          </span>
        ))}
      </div>

      <div className="row" style={{ marginTop: 14 }}>
        <div className="field grow">
          <input
            type="text"
            data-testid="new-participant-input"
            placeholder="Ajouter un participant"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
        </div>
        <button className="secondary" data-testid="add-participant-submit" onClick={add}>
          Ajouter
        </button>
      </div>
    </div>
  );
}
