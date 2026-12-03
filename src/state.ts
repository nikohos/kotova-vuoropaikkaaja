import { createDemoDay } from './data/demoData';
import { formatTime } from './domain/areas';
import {
  assignJob,
  getCleaner,
  getCustomer,
  jobEnd,
  markAbsent,
  setJobStatus,
  type PlanStep,
} from './domain/scheduling';
import type { DayData, Job, LogEntry, Notice } from './domain/types';

// Sovelluksen tila ja sen muutokset yhdessä paikassa (React useReducer).
// Reducer kutsuu domain-funktioita ja lisää niiden päälle ilmoitukset ja tapahtumalokin.

export interface AppState {
  day: DayData;
  notices: Notice[];
  log: LogEntry[];
  selectedJobId: string | null;
  plan: PlanStep[] | null; // esikatseltava kokonaisehdotus, ei vielä hyväksytty
}

export type Action =
  | { type: 'markAbsent'; cleanerId: string }
  | { type: 'assign'; jobId: string; cleanerId: string }
  | { type: 'callCustomer'; jobId: string }
  | { type: 'resolve'; jobId: string; outcome: 'rescheduled' | 'cancelled' }
  | { type: 'showPlan'; plan: PlanStep[] }
  | { type: 'applyPlan' }
  | { type: 'discardPlan' }
  | { type: 'toggleNotice'; id: string }
  | { type: 'select'; jobId: string | null }
  | { type: 'reset' };

export const initialState = (): AppState => ({
  day: createDemoDay(),
  notices: [],
  log: [{ time: now(), text: 'Päivän vuorot ladattu.' }],
  selectedJobId: null,
  plan: null,
});

function now() {
  return new Date().toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' });
}

const when = (j: Job) => `${formatTime(j.start)}–${formatTime(jobEnd(j))}`;

function withLog(state: AppState, text: string): AppState {
  return { ...state, log: [{ time: now(), text }, ...state.log] };
}

function withNotice(state: AppState, n: Omit<Notice, 'id' | 'done'>): AppState {
  // Saman kohteen vanha, hoitamaton ilmoitus samalle vastaanottajalle korvataan uudella.
  const notices = state.notices.filter((x) => !(x.to === n.to && x.kind === n.kind && !x.done && x.text === n.text));
  return { ...state, notices: [{ ...n, id: `n${state.notices.length + 1}-${Date.now()}`, done: false }, ...notices] };
}

function doAssign(state: AppState, jobId: string, cleanerId: string): AppState {
  const before = state.day.jobs.find((j) => j.id === jobId)!;
  const day = assignJob(state.day, jobId, cleanerId);
  const job = day.jobs.find((j) => j.id === jobId)!;
  const customer = getCustomer(day, job.customerId);
  const cleaner = getCleaner(day, cleanerId);
  const original = getCleaner(day, job.originalCleanerId);

  let s: AppState = { ...state, day };
  s = withLog(s, `${customer.name} ${when(job)} → ${cleaner.name}`);

  // Jos kohde siirtyy toiselta (ei poissaolevalta) tekijältä, hänellekin kerrotaan.
  if (before.status === 'assigned' && before.cleanerId && before.cleanerId !== cleanerId) {
    const prev = getCleaner(day, before.cleanerId);
    s = withNotice(s, { to: prev.name, kind: 'siivoojalle', text: `Kohde ${customer.name} ${when(job)} on siirretty toiselle tekijälle.` });
  }

  const access =
    customer.keyArrangement === 'avain siivoojalla'
      ? cleaner.id === original.id
        ? 'avain sinulla'
        : `avain on siivoojalla ${original.name} – työnjohto sopii noudon`
      : customer.keyArrangement === 'avain toimistolla'
        ? 'hae avain toimistolta ennen kohdetta'
        : customer.keyArrangement;

  s = withNotice(s, {
    to: cleaner.name,
    kind: 'siivoojalle',
    text: `Uusi kohde tänään: ${customer.name}, ${customer.area}, klo ${when(job)} (${job.service}). Kulku: ${access}.${customer.note ? ' ' + customer.note : ''}`,
  });

  if (cleaner.id !== original.id) {
    s = withNotice(s, {
      to: customer.name,
      kind: 'asiakkaalle',
      text: `Hei! Tämänpäiväisen siivouksenne klo ${formatTime(job.start)} tekee ${cleaner.name}, koska ${original.name} on estynyt. Aika ja palvelu pysyvät ennallaan.`,
    });
  }
  return s;
}

function doCallCustomer(state: AppState, jobId: string): AppState {
  const day = setJobStatus(state.day, jobId, 'call_customer');
  const job = day.jobs.find((j) => j.id === jobId)!;
  const customer = getCustomer(day, job.customerId);
  let s: AppState = { ...state, day };
  s = withLog(s, `${customer.name} ${when(job)}: ei sopivaa tekijää → soittolistalle`);
  return withNotice(s, {
    to: customer.name,
    kind: 'soitto',
    text: `Soita: ${job.service} klo ${when(job)} ei onnistu tänään. Tarjoa uutta aikaa (tai peruutus ilman kuluja).`,
  });
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'markAbsent': {
      const cleaner = getCleaner(state.day, action.cleanerId);
      const day = markAbsent(state.day, action.cleanerId);
      const freed = day.jobs.filter((j) => j.originalCleanerId === cleaner.id && j.status === 'open').length;
      const firstOpen = day.jobs.filter((j) => j.status === 'open').sort((a, b) => a.start - b.start)[0];
      return withLog(
        { ...state, day, selectedJobId: firstOpen?.id ?? state.selectedJobId, plan: null },
        `${cleaner.name} merkitty poissaolevaksi – ${freed} kohdetta vailla tekijää`,
      );
    }
    case 'assign':
      return { ...doAssign(state, action.jobId, action.cleanerId), plan: null };
    case 'callCustomer':
      return { ...doCallCustomer(state, action.jobId), plan: null };
    case 'resolve': {
      const day = setJobStatus(state.day, action.jobId, action.outcome);
      const job = day.jobs.find((j) => j.id === action.jobId)!;
      const customer = getCustomer(day, job.customerId);
      const notices = state.notices.map((n) => (n.kind === 'soitto' && n.to === customer.name ? { ...n, done: true } : n));
      const label = action.outcome === 'rescheduled' ? 'siirretty toiselle päivälle' : 'peruttu asiakkaan kanssa sovitusti';
      return withLog({ ...state, day, notices, selectedJobId: null }, `${customer.name} ${when(job)}: ${label}`);
    }
    case 'showPlan':
      return { ...state, plan: action.plan };
    case 'applyPlan': {
      if (!state.plan) return state;
      let s = state;
      for (const step of state.plan) {
        s = step.cleanerId ? doAssign(s, step.jobId, step.cleanerId) : doCallCustomer(s, step.jobId);
      }
      return { ...s, plan: null };
    }
    case 'discardPlan':
      return { ...state, plan: null };
    case 'toggleNotice':
      return { ...state, notices: state.notices.map((n) => (n.id === action.id ? { ...n, done: !n.done } : n)) };
    case 'select':
      return { ...state, selectedJobId: action.jobId };
    case 'reset':
      return initialState();
  }
}
