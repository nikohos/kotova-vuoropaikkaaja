import { describe, expect, it } from 'vitest';
import { createDemoDay } from '../data/demoData';
import { assignJob, evaluateCandidates, markAbsent, planReassignment, setJobStatus } from './scheduling';
import type { DayData } from './types';

const ids = (xs: { cleaner: { id: string } }[]) => xs.map((x) => x.cleaner.id);
const reasonsOf = (day: DayData, jobId: string, cleanerId: string) =>
  evaluateCandidates(day, jobId).rejected.find((r) => r.cleaner.id === cleanerId)?.reasons ?? [];

describe('markAbsent', () => {
  it('vapauttaa poissaolevan kohteet avoimiksi eikä koske muihin', () => {
    const day = markAbsent(createDemoDay(), 'aino');
    const ainos = day.jobs.filter((j) => j.originalCleanerId === 'aino');
    expect(ainos.every((j) => j.status === 'open' && j.cleanerId === null)).toBe(true);
    const others = day.jobs.filter((j) => j.originalCleanerId !== 'aino');
    expect(others.every((j) => j.status === 'assigned')).toBe(true);
  });

  it('ei muuta alkuperäistä dataa (puhdas funktio)', () => {
    const original = createDemoDay();
    markAbsent(original, 'aino');
    expect(original.absentCleanerIds).toEqual([]);
    expect(original.jobs.find((j) => j.id === 'j1')!.status).toBe('assigned');
  });
});

describe('evaluateCandidates – kovat ehdot', () => {
  const day = markAbsent(createDemoDay(), 'aino');

  it('hylkää poissaolevan', () => {
    expect(reasonsOf(day, 'j1', 'aino')).toContain('Poissa tänään');
  });

  it('hylkää lemmikkiallergisen kohteessa, jossa on lemmikki', () => {
    expect(reasonsOf(day, 'j1', 'leena').some((r) => r.includes('Lemmikkiallergia'))).toBe(true);
  });

  it('hylkää ilman vaadittua osaamista', () => {
    expect(reasonsOf(day, 'j2', 'jari')).toContain('Ei osaamista: ikkunanpesu');
  });

  it('hylkää työvuoron ulkopuolella', () => {
    expect(reasonsOf(day, 'j1', 'sanna').some((r) => r.startsWith('Ei työvuorossa'))).toBe(true);
  });

  it('hylkää päällekkäisen kohteen', () => {
    expect(reasonsOf(day, 'j1', 'mikko').some((r) => r.startsWith('Päällekkäin'))).toBe(true);
  });

  it('hylkää, jos siirtymä edellisestä kohteesta ei ehdi', () => {
    // Leena on Töölössä klo 11 asti, Kalasatamaan ei ehdi klo 10:45.
    expect(reasonsOf(day, 'j2', 'leena').some((r) => r.startsWith('Päällekkäin') || r.startsWith('Ei ehdi'))).toBe(true);
  });

  it('hylkää, jos viikkotunnit ylittyisivät', () => {
    expect(reasonsOf(day, 'j4', 'leena').some((r) => r.startsWith('Viikkotunnit ylittyisivät'))).toBe(true);
  });
});

describe('evaluateCandidates – järjestys', () => {
  it('suosii asiakkaan tuntevaa, vaikka siirtymä olisi pidempi', () => {
    const day = markAbsent(createDemoDay(), 'aino');
    const { candidates } = evaluateCandidates(day, 'j2');
    expect(ids(candidates)).toEqual(['pekka', 'oskari']);
    expect(candidates[0].reasons).toContain('Käynyt asiakkaalla aiemmin');
  });

  it('varoittaa, kun avain on poissaolevalla siivoojalla', () => {
    const day = markAbsent(createDemoDay(), 'aino');
    const best = evaluateCandidates(day, 'j1').candidates[0];
    expect(best.cleaner.id).toBe('jari');
    expect(best.warnings.some((w) => w.includes('Aino Laakso'))).toBe(true);
  });

  it('huomioi juuri tehdyn määrityksen seuraavissa arvioissa', () => {
    let day = markAbsent(createDemoDay(), 'aino');
    day = assignJob(day, 'j2', 'pekka');
    // Pekka on nyt Kalasatamassa ennen Munkkiniemen kohdetta, joten siirtymä lasketaan sieltä.
    const pekka = evaluateCandidates(day, 'j4').candidates.find((c) => c.cleaner.id === 'pekka')!;
    expect(pekka.reasons[0]).toContain('edellisestä kohteesta (Kalasatama)');
  });
});

describe('planReassignment', () => {
  it('jakaa Ainon kohteet ja merkitsee ratkaisemattoman soitettavaksi', () => {
    const day = markAbsent(createDemoDay(), 'aino');
    const plan = planReassignment(day);
    const byJob = Object.fromEntries(plan.map((s) => [s.jobId, s.cleanerId]));
    expect(byJob).toEqual({ j1: 'jari', j2: 'pekka', j3: null, j4: expect.any(String) });
  });

  it('ei koskaan tuota päällekkäisiä kohteita samalle siivoojalle', () => {
    let day = markAbsent(createDemoDay(), 'aino');
    for (const step of planReassignment(day)) {
      day = step.cleanerId ? assignJob(day, step.jobId, step.cleanerId) : setJobStatus(day, step.jobId, 'call_customer');
    }
    for (const c of day.cleaners) {
      const js = day.jobs.filter((j) => j.cleanerId === c.id && j.status === 'assigned').sort((a, b) => a.start - b.start);
      for (let i = 1; i < js.length; i++) {
        expect(js[i].start).toBeGreaterThanOrEqual(js[i - 1].start + js[i - 1].duration);
      }
    }
  });

  it('palauttaa tyhjän suunnitelman, kun avoimia kohteita ei ole', () => {
    expect(planReassignment(createDemoDay())).toEqual([]);
  });
});
