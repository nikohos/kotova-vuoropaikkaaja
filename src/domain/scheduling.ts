import { formatHours, formatTime, travelMinutes } from './areas';
import type { Area, Cleaner, Customer, DayData, Job } from './types';

// Korvaajaehdotusten logiikka. Kaikki funktiot ovat "puhtaita": ne eivät muuta
// syötettä vaan palauttavat uuden arvon. Siksi niitä on helppo testata ilman käyttöliittymää.

/** Alle tämän väljyyden (min) siirtymä merkitään tiukaksi. */
export const TIGHT_TRANSFER_MIN = 10;

export interface Candidate {
  cleaner: Cleaner;
  score: number;
  reasons: string[]; // miksi sopii (näytetään työnjohtajalle)
  warnings: string[]; // sopii, mutta huomioitavaa
}

export interface Rejection {
  cleaner: Cleaner;
  reasons: string[]; // miksi ei käy
}

export interface Evaluation {
  candidates: Candidate[]; // paras ensin
  rejected: Rejection[];
}

export const jobEnd = (job: Job) => job.start + job.duration;

export function getCustomer(day: DayData, id: string): Customer {
  const c = day.customers.find((x) => x.id === id);
  if (!c) throw new Error(`Tuntematon asiakas ${id}`);
  return c;
}

export function getCleaner(day: DayData, id: string): Cleaner {
  const c = day.cleaners.find((x) => x.id === id);
  if (!c) throw new Error(`Tuntematon siivooja ${id}`);
  return c;
}

/** Siivoojalle tänään määritetyt kohteet aikajärjestyksessä. */
export function cleanerJobs(day: DayData, cleanerId: string, excludeJobId?: string): Job[] {
  return day.jobs
    .filter((j) => j.status === 'assigned' && j.cleanerId === cleanerId && j.id !== excludeJobId)
    .sort((a, b) => a.start - b.start);
}

export function todayHours(day: DayData, cleanerId: string, excludeJobId?: string): number {
  return cleanerJobs(day, cleanerId, excludeJobId).reduce((sum, j) => sum + j.duration, 0) / 60;
}

const jobLabel = (day: DayData, j: Job) =>
  `${getCustomer(day, j.customerId).name} ${formatTime(j.start)}–${formatTime(jobEnd(j))}`;

/**
 * Arvioi jokaisen siivoojan sopivuuden annettuun kohteeseen.
 * Kovat ehdot (osaaminen, allergia, työvuoro, viikkotunnit, aikataulu) hylkäävät.
 * Pehmeät tekijät (siirtymäaika, tuttu asiakas, tiukka aikataulu) vaikuttavat järjestykseen.
 */
export function evaluateCandidates(day: DayData, jobId: string): Evaluation {
  const job = day.jobs.find((j) => j.id === jobId);
  if (!job) throw new Error(`Tuntematon kohde ${jobId}`);
  const customer = getCustomer(day, job.customerId);
  const end = jobEnd(job);

  const candidates: Candidate[] = [];
  const rejected: Rejection[] = [];

  for (const cleaner of day.cleaners) {
    // Nykyistä tekijää ei ehdoteta itselleen.
    if (job.status === 'assigned' && job.cleanerId === cleaner.id) continue;

    const no: string[] = [];

    if (day.absentCleanerIds.includes(cleaner.id)) no.push('Poissa tänään');
    if (!cleaner.services.includes(job.service)) no.push(`Ei osaamista: ${job.service}`);
    if (customer.hasPets && cleaner.petAllergy) no.push('Lemmikkiallergia – asiakkaalla lemmikki');
    if (job.start < cleaner.shiftStart || end > cleaner.shiftEnd) {
      no.push(`Ei työvuorossa (vuoro ${formatTime(cleaner.shiftStart)}–${formatTime(cleaner.shiftEnd)})`);
    }

    const weekTotal = cleaner.otherDaysHours + todayHours(day, cleaner.id, job.id) + job.duration / 60;
    if (weekTotal > cleaner.maxWeekHours) {
      no.push(`Viikkotunnit ylittyisivät (${formatHours(weekTotal)} / ${formatHours(cleaner.maxWeekHours)})`);
    }

    // Aikataulu: päällekkäisyys ja siirtymät edelliseltä ja seuraavalle kohteelle.
    const others = cleanerJobs(day, cleaner.id, job.id);
    const overlap = others.find((o) => o.start < end && job.start < jobEnd(o));
    const prev = [...others].reverse().find((o) => jobEnd(o) <= job.start);
    const next = others.find((o) => o.start >= end);

    const fromArea: Area = prev ? getCustomer(day, prev.customerId).area : cleaner.homeArea;
    const travelBefore = travelMinutes(fromArea, customer.area);
    const slackBefore = prev ? job.start - (jobEnd(prev) + travelBefore) : Infinity;
    const travelAfter = next ? travelMinutes(customer.area, getCustomer(day, next.customerId).area) : 0;
    const slackAfter = next ? next.start - (end + travelAfter) : Infinity;

    if (overlap) {
      no.push(`Päällekkäin: ${jobLabel(day, overlap)}`);
    } else {
      if (slackBefore < 0) no.push(`Ei ehdi edellisestä kohteesta (${fromArea}, siirtymä ${travelBefore} min)`);
      if (slackAfter < 0) no.push(`Ei ehdi seuraavaan kohteeseen: ${jobLabel(day, next!)}`);
    }

    if (no.length > 0) {
      rejected.push({ cleaner, reasons: no });
      continue;
    }

    // Sopiva: lasketaan pisteet. Lähtö 100, siirtymäminuutit vähentävät.
    let score = 100 - travelBefore;
    const reasons: string[] = [];
    const warnings: string[] = [];

    reasons.push(`Siirtymä ${prev ? 'edellisestä kohteesta' : 'kotialueelta'} (${fromArea}) ~${travelBefore} min`);

    if (customer.previousCleanerIds.includes(cleaner.id)) {
      score += 25;
      reasons.push('Käynyt asiakkaalla aiemmin');
    }

    const hoursLeft = cleaner.maxWeekHours - weekTotal;
    reasons.push(`Viikkotunteja jää ${formatHours(hoursLeft)}`);

    const tightest = Math.min(slackBefore, slackAfter);
    if (tightest < TIGHT_TRANSFER_MIN) {
      score -= 10;
      warnings.push(`Tiukka siirtymä (väljyyttä ${tightest} min)`);
    }

    if (customer.keyArrangement === 'avain siivoojalla') {
      const keyHolder = getCleaner(day, job.originalCleanerId).name;
      warnings.push(`Avain on siivoojalla ${keyHolder} – sovi avaimen nouto`);
    } else if (customer.keyArrangement === 'avain toimistolla') {
      warnings.push('Avain haettava toimistolta ennen kohdetta');
    }

    candidates.push({ cleaner, score, reasons, warnings });
  }

  candidates.sort((a, b) => b.score - a.score || a.cleaner.name.localeCompare(b.cleaner.name, 'fi'));
  return { candidates, rejected };
}

// ---------- Tilamuutokset ----------

/** Merkitsee siivoojan poissaolevaksi: hänen kohteensa vapautuvat avoimiksi. */
export function markAbsent(day: DayData, cleanerId: string): DayData {
  if (day.absentCleanerIds.includes(cleanerId)) return day;
  return {
    ...day,
    absentCleanerIds: [...day.absentCleanerIds, cleanerId],
    jobs: day.jobs.map((j) =>
      j.cleanerId === cleanerId && j.status === 'assigned' ? { ...j, cleanerId: null, status: 'open' } : j,
    ),
  };
}

export function assignJob(day: DayData, jobId: string, cleanerId: string): DayData {
  return {
    ...day,
    jobs: day.jobs.map((j) => (j.id === jobId ? { ...j, cleanerId, status: 'assigned' } : j)),
  };
}

export function setJobStatus(day: DayData, jobId: string, status: 'call_customer' | 'rescheduled' | 'cancelled'): DayData {
  return {
    ...day,
    jobs: day.jobs.map((j) => (j.id === jobId ? { ...j, cleanerId: null, status } : j)),
  };
}

export interface PlanStep {
  jobId: string;
  cleanerId: string | null; // null = ei sopivaa tekijää -> soitto asiakkaalle
  candidate?: Candidate;
}

/**
 * Ehdottaa tekijät kaikille avoimille kohteille aikajärjestyksessä (ahne algoritmi):
 * jokaiselle valitaan sen hetken paras ehdokas, ja valinta huomioidaan seuraavissa.
 * Ahne tapa ei aina löydä matemaattisesti parasta kokonaisuutta, mutta se on
 * työnjohtajalle ennustettava ja helppo perustella.
 */
export function planReassignment(day: DayData): PlanStep[] {
  let working = day;
  const steps: PlanStep[] = [];
  const open = day.jobs.filter((j) => j.status === 'open').sort((a, b) => a.start - b.start);

  for (const job of open) {
    const best = evaluateCandidates(working, job.id).candidates[0];
    if (best) {
      working = assignJob(working, job.id, best.cleaner.id);
      steps.push({ jobId: job.id, cleanerId: best.cleaner.id, candidate: best });
    } else {
      steps.push({ jobId: job.id, cleanerId: null });
    }
  }
  return steps;
}
