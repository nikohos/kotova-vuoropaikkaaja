import { useReducer } from 'react';
import { JobPanel } from './components/JobPanel';
import { NoticesPanel } from './components/NoticesPanel';
import { PlanPreview } from './components/PlanPreview';
import { Timeline } from './components/Timeline';
import { planReassignment } from './domain/scheduling';
import { initialState, reducer } from './state';

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const { day } = state;

  const open = day.jobs.filter((j) => j.status === 'open');
  const toCall = day.jobs.filter((j) => j.status === 'call_customer');
  const nothingHappened = day.absentCleanerIds.length === 0;

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Vuoropaikkaaja</h1>
          <p className="muted">{day.dateLabel} · demo, kaikki tiedot kuvitteellisia</p>
        </div>
        <div className="stats">
          <span className={`chip ${open.length ? 'chip--danger' : ''}`}>Vailla tekijää: {open.length}</span>
          <span className={`chip ${toCall.length ? 'chip--warn' : ''}`}>Soitettavat: {toCall.length}</span>
          <button className="btn btn--ghost" onClick={() => dispatch({ type: 'reset' })}>
            Palauta demo alkutilaan
          </button>
        </div>
      </header>

      {nothingHappened && (
        <div className="callout callout--info intro">
          <strong>Kokeile:</strong> Kello on 6:45 ja <em>Aino Laakso</em> soittaa sairastuneensa. Paina Ainon rivillä{' '}
          <em>Ilmoita poissaolo</em>. Hänen neljä kohdettaan siirtyvät riville "Ilman tekijää", ja voit jakaa ne
          yksitellen tai pyytää ehdotuksen kaikille kerralla.
        </div>
      )}

      {open.length > 0 && !state.plan && (
        <div className="callout callout--danger banner">
          <span>
            <strong>{open.length} kohdetta vailla tekijää.</strong> Valitse kohde aikajanalta tai pyydä ehdotus kaikille.
          </span>
          <button className="btn" onClick={() => dispatch({ type: 'showPlan', plan: planReassignment(day) })}>
            Ehdota korvaajat kaikille
          </button>
        </div>
      )}

      {state.plan && (
        <PlanPreview
          day={day}
          plan={state.plan}
          onApply={() => dispatch({ type: 'applyPlan' })}
          onDiscard={() => dispatch({ type: 'discardPlan' })}
        />
      )}

      <main className="main">
        <Timeline
          day={day}
          selectedJobId={state.selectedJobId}
          onSelect={(jobId) => dispatch({ type: 'select', jobId })}
          onMarkAbsent={(cleanerId) => dispatch({ type: 'markAbsent', cleanerId })}
        />
        <JobPanel day={day} jobId={state.selectedJobId} dispatch={dispatch} />
      </main>

      <NoticesPanel notices={state.notices} log={state.log} onToggle={(id) => dispatch({ type: 'toggleNotice', id })} />
    </div>
  );
}
