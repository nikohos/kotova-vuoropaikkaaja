import { formatTime } from '../domain/areas';
import { evaluateCandidates, getCleaner, getCustomer, jobEnd } from '../domain/scheduling';
import type { DayData } from '../domain/types';
import type { Action } from '../state';

const STATUS_LABEL = {
  assigned: 'Tekijä määritetty',
  open: 'Vailla tekijää',
  call_customer: 'Soitettava asiakkaalle',
  rescheduled: 'Siirretty toiselle päivälle',
  cancelled: 'Peruttu',
} as const;

interface Props {
  day: DayData;
  jobId: string | null;
  dispatch: (a: Action) => void;
}

export function JobPanel({ day, jobId, dispatch }: Props) {
  const job = jobId ? day.jobs.find((j) => j.id === jobId) : undefined;
  if (!job) {
    return (
      <aside className="panel panel--empty">
        <p>Valitse kohde aikajanalta nähdäksesi tiedot ja korvaajaehdotukset.</p>
      </aside>
    );
  }

  const customer = getCustomer(day, job.customerId);
  const original = getCleaner(day, job.originalCleanerId);
  const current = job.cleanerId ? getCleaner(day, job.cleanerId) : null;
  const done = job.status === 'rescheduled' || job.status === 'cancelled';
  const { candidates, rejected } = done ? { candidates: [], rejected: [] } : evaluateCandidates(day, job.id);

  return (
    <aside className="panel" aria-live="polite">
      <header className="panel__head">
        <h2>{customer.name}</h2>
        <span className={`status status--${job.status}`}>{STATUS_LABEL[job.status]}</span>
      </header>

      <dl className="facts">
        <dt>Aika</dt>
        <dd>
          {formatTime(job.start)}–{formatTime(jobEnd(job))}
        </dd>
        <dt>Palvelu</dt>
        <dd>{job.service}</dd>
        <dt>Alue</dt>
        <dd>{customer.area}</dd>
        <dt>Kulku</dt>
        <dd>{customer.keyArrangement}</dd>
        <dt>Lemmikit</dt>
        <dd>{customer.hasPets ? 'Kyllä' : 'Ei'}</dd>
        <dt>Tekijä</dt>
        <dd>
          {current ? current.name : '—'}
          {current && current.id !== original.id && <small> (alun perin {original.name})</small>}
          {!current && <small> (alun perin {original.name})</small>}
        </dd>
        {customer.note && (
          <>
            <dt>Huom.</dt>
            <dd>{customer.note}</dd>
          </>
        )}
      </dl>

      {job.status === 'call_customer' && (
        <div className="callout callout--warn">
          <strong>Soita asiakkaalle ja kirjaa lopputulos</strong>
          <p>Kohteeseen ei löytynyt sopivaa tekijää. Sovi asiakkaan kanssa uusi aika tai peruutus.</p>
          <div className="row">
            <button className="btn" onClick={() => dispatch({ type: 'resolve', jobId: job.id, outcome: 'rescheduled' })}>
              Siirretty toiselle päivälle
            </button>
            <button className="btn btn--ghost" onClick={() => dispatch({ type: 'resolve', jobId: job.id, outcome: 'cancelled' })}>
              Asiakas perui
            </button>
          </div>
        </div>
      )}

      {!done && (
        <section>
          <h3>{job.status === 'assigned' ? 'Vaihda tekijää' : 'Ehdotetut korvaajat'}</h3>

          {candidates.length === 0 ? (
            <div className="callout callout--danger">
              <strong>Sopivaa tekijää ei löydy.</strong>
              {job.status === 'open' && (
                <>
                  <p>Kaikki vaihtoehdot on hylätty alla luetelluista syistä.</p>
                  <button className="btn btn--danger" onClick={() => dispatch({ type: 'callCustomer', jobId: job.id })}>
                    Siirrä soittolistalle
                  </button>
                </>
              )}
            </div>
          ) : (
            <ol className="candidates">
              {candidates.map((c, i) => (
                <li key={c.cleaner.id} className={`cand ${i === 0 ? 'cand--best' : ''}`}>
                  <div className="cand__head">
                    <strong>{c.cleaner.name}</strong>
                    {i === 0 && <span className="badge">Paras ehdotus</span>}
                    <span className="cand__score" title="Pisteet: 100 − siirtymä + 25 tuttu asiakas − 10 tiukka siirtymä">
                      {c.score} p
                    </span>
                  </div>
                  <ul className="reasons">
                    {c.reasons.map((r) => (
                      <li key={r}>✓ {r}</li>
                    ))}
                    {c.warnings.map((w) => (
                      <li key={w} className="warn">
                        ⚠ {w}
                      </li>
                    ))}
                  </ul>
                  <button
                    className={`btn ${i === 0 ? '' : 'btn--ghost'}`}
                    onClick={() => dispatch({ type: 'assign', jobId: job.id, cleanerId: c.cleaner.id })}
                  >
                    Valitse {c.cleaner.name.split(' ')[0]}
                  </button>
                </li>
              ))}
            </ol>
          )}

          {job.status === 'open' && candidates.length > 0 && (
            <button className="btn btn--link" onClick={() => dispatch({ type: 'callCustomer', jobId: job.id })}>
              Ei sovi kenellekään → siirrä soittolistalle
            </button>
          )}

          {rejected.length > 0 && (
            <details className="rejected">
              <summary>Miksi muut eivät käy ({rejected.length})</summary>
              <ul>
                {rejected.map((r) => (
                  <li key={r.cleaner.id}>
                    <strong>{r.cleaner.name}:</strong> {r.reasons.join(' · ')}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </aside>
  );
}
