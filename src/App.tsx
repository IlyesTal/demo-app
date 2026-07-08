import { CreateGroup, ParticipantsPanel } from './components/GroupSetup';
import { ExpenseForm } from './components/ExpenseForm';
import { ExpenseList } from './components/ExpenseList';
import { Balances } from './components/Balances';
import { Settlements } from './components/Settlements';
import { loadGroup, useStore } from './store/store';
import { makeSeedGroup } from './lib/seed';

export function App() {
  const { group } = useStore();

  return (
    <div className="app" data-testid="app">
      <header className="app-header">
        <div>
          <h1>💸 FairShare</h1>
          <span className="tagline">Partagez les dépenses, réglez les comptes.</span>
        </div>
        {!group && (
          <div className="header-actions">
            <button
              className="secondary"
              data-testid="load-seed"
              onClick={() => loadGroup(makeSeedGroup())}
            >
              Charger la démo
            </button>
          </div>
        )}
      </header>

      {!group ? (
        <CreateGroup />
      ) : (
        <>
          <ParticipantsPanel group={group} />
          <ExpenseForm group={group} />
          <ExpenseList group={group} />
          <Balances group={group} />
          <Settlements group={group} />
        </>
      )}
    </div>
  );
}
