import { formatTime } from '../domain/areas';
import { getCleaner, getCustomer, jobEnd, type PlanStep } from '../domain/scheduling';
import type { DayData } from '../domain/types';

interface Props {
  day: DayData;
  plan: PlanStep[];
  onApply: () => void;
  onDiscard: () => void;
}

/** Kokonaisehdotus näytetään ensin esikatseluna: työnjohtaja hyväksyy, järjestelmä ei päätä yksin. */
export function PlanPreview({ day, plan, onApply, onDiscard }: Props) {
  return (
    <div className="plan" role="dialog" aria-label="Ehdotus korvaajiksi">
      <h3>Ehdotus avoimille kohteille</h3>
      <table>
        <thead>
          <tr>
            <th>Aika</th>
            <th>Asiakas</th>
            <th>Ehdotus</th>
            <th>Huomioitavaa</th>
          </tr>
        </thead>
        <tbody>
          {plan.map((s) => {
            const job = day.jobs.find((j) => j.id === s.jobId)!;
            const customer = getCustomer(day, job.customerId);
            return (
              <tr key={s.jobId} className={s.cleanerId ? '' : 'plan__none'}>
                <td>
                  {formatTime(job.start)}–{formatTime(jobEnd(job))}
                </td>
                <td>
                  {customer.name}
                  <small> · {job.service}</small>
                </td>
                <td>{s.cleanerId ? <strong>{getCleaner(day, s.cleanerId).name}</strong> : '☎ Soitto asiakkaalle'}</td>
                <td>{s.candidate?.warnings.join(' · ') || (s.cleanerId ? '—' : 'Ei sopivaa tekijää')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="row">
        <button className="btn" onClick={onApply}>
          Hyväksy ehdotus
        </button>
        <button className="btn btn--ghost" onClick={onDiscard}>
          Peruuta – valitsen itse
        </button>
      </div>
    </div>
  );
}
