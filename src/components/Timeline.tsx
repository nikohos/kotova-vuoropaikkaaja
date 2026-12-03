import { useState } from 'react';
import { formatTime } from '../domain/areas';
import { getCustomer, jobEnd } from '../domain/scheduling';
import type { DayData, Job } from '../domain/types';

const DAY_START = 7 * 60;
const DAY_END = 18 * 60;
const SPAN = DAY_END - DAY_START;
const HOURS = Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }, (_, i) => 7 + i);

const pct = (min: number) => `${((min - DAY_START) / SPAN) * 100}%`;
const LANE_H = 52; // yhden kaistan korkeus pikseleinä

/** Jakaa päällekkäiset kohteet omille kaistoilleen, jotta ne eivät peitä toisiaan. */
function assignLanes(jobs: Job[]): Map<string, number> {
  const laneEnds: number[] = [];
  const lanes = new Map<string, number>();
  for (const j of [...jobs].sort((a, b) => a.start - b.start)) {
    let lane = laneEnds.findIndex((end) => end <= j.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = jobEnd(j);
    lanes.set(j.id, lane);
  }
  return lanes;
}

const rowHeight = (lanes: Map<string, number>) => Math.max(1, ...[...lanes.values()].map((l) => l + 1)) * LANE_H + 12;

interface Props {
  day: DayData;
  selectedJobId: string | null;
  onSelect: (jobId: string) => void;
  onMarkAbsent: (cleanerId: string) => void;
}

export function Timeline({ day, selectedJobId, onSelect, onMarkAbsent }: Props) {
  // Kaksivaiheinen vahvistus: ensimmäinen painallus kysyy, toinen vahvistaa.
  const [confirming, setConfirming] = useState<string | null>(null);

  const unassigned = day.jobs.filter((j) => j.status === 'open' || j.status === 'call_customer');
  const openLanes = assignLanes(unassigned);

  const block = (lanes: Map<string, number>) => (j: Job) => {
    const c = getCustomer(day, j.customerId);
    return (
      <button
        key={j.id}
        className={`job job--${j.service} job--${j.status} ${selectedJobId === j.id ? 'job--selected' : ''}`}
        style={{
          left: pct(j.start),
          width: `calc(${pct(jobEnd(j))} - ${pct(j.start)})`,
          top: 6 + (lanes.get(j.id) ?? 0) * LANE_H,
          height: LANE_H - 6,
        }}
        onClick={() => onSelect(j.id)}
        title={`${c.name}, ${c.area}, ${formatTime(j.start)}–${formatTime(jobEnd(j))}, ${j.service}`}
      >
        <span className="job__name">{c.name}</span>
        <span className="job__meta">
          {formatTime(j.start)} · {c.area}
        </span>
        {j.status === 'call_customer' && <span className="job__flag">☎</span>}
      </button>
    );
  };

  return (
    <div className="timeline" role="region" aria-label="Päivän aikajana">
      <div className="timeline__inner">
        <div className="tl-row tl-row--header">
          <div className="tl-name" />
          <div className="tl-track">
            {HOURS.map((hr) => (
              <span key={hr} className="tl-hour" style={{ left: pct(hr * 60) }}>
                {hr}
              </span>
            ))}
          </div>
        </div>

        <div
          className={`tl-row tl-row--open ${unassigned.length ? 'has-items' : ''}`}
          style={{ minHeight: rowHeight(openLanes) }}
        >
          <div className="tl-name">
            <strong>Ilman tekijää</strong>
            <small>{unassigned.length ? `${unassigned.length} kohdetta` : 'Kaikki kohteet katettu'}</small>
          </div>
          <div className="tl-track">{unassigned.map(block(openLanes))}</div>
        </div>

        {day.cleaners.map((cl) => {
          const absent = day.absentCleanerIds.includes(cl.id);
          const jobs = day.jobs.filter((j) => j.status === 'assigned' && j.cleanerId === cl.id);
          const lanes = assignLanes(jobs);
          return (
            <div key={cl.id} className={`tl-row ${absent ? 'tl-row--absent' : ''}`} style={{ minHeight: rowHeight(lanes) }}>
              <div className="tl-name">
                <strong>{cl.name}</strong>
                <small>
                  {absent ? 'Poissa' : `${formatTime(cl.shiftStart)}–${formatTime(cl.shiftEnd)} · ${cl.homeArea}`}
                </small>
                {!absent &&
                  (confirming === cl.id ? (
                    <span className="confirm">
                      <button className="btn btn--danger btn--xs" onClick={() => { onMarkAbsent(cl.id); setConfirming(null); }}>
                        Vahvista poissaolo
                      </button>
                      <button className="btn btn--ghost btn--xs" onClick={() => setConfirming(null)}>
                        Peru
                      </button>
                    </span>
                  ) : (
                    <button className="btn btn--ghost btn--xs" onClick={() => setConfirming(cl.id)}>
                      Ilmoita poissaolo
                    </button>
                  ))}
              </div>
              <div className="tl-track">
                {/* Työvuoron ulkopuolinen aika harmaana */}
                <span className="tl-off" style={{ left: 0, width: pct(cl.shiftStart) }} />
                <span className="tl-off" style={{ left: pct(cl.shiftEnd), right: 0 }} />
                {jobs.map(block(lanes))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="legend">
        <span className="dot dot--perussiivous" /> perussiivous
        <span className="dot dot--ikkunanpesu" /> ikkunanpesu
        <span className="dot dot--suursiivous" /> suursiivous
        <span className="dot dot--muuttosiivous" /> muuttosiivous
        <span className="legend__off" /> ei työvuorossa
      </div>
    </div>
  );
}
