import type { Cleaner, Customer, DayData, Job } from '../domain/types';

// KAIKKI TIEDOT OVAT KUVITTEELLISIA. Nimet, osoitealueet ja aikataulut on keksitty demoa varten.
//
// Skenaario: maanantaiaamuna Aino Laakso ilmoittaa sairastuneensa. Hänellä on neljä kohdetta.
// Data on rakennettu niin, että ehdotuslogiikka joutuu käyttämään kaikkia sääntöjään:
//  - Kallion kohteessa on koira -> allerginen Leena ei käy
//  - Kalasataman ikkunanpesuun on kaksi pätevää; toinen tuntee asiakkaan
//  - Töölön suursiivoukseen ei löydy ketään -> asiakkaalle soitetaan
//  - Munkkiniemen kohteen avain on toimistolla -> varoitus
//  - Leenan viikkotunnit ovat lähes täynnä

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

export const cleaners: Cleaner[] = [
  { id: 'aino', name: 'Aino Laakso', homeArea: 'Kallio', services: ['perussiivous', 'ikkunanpesu', 'suursiivous'], petAllergy: false, shiftStart: h(7, 30), shiftEnd: h(16, 30), maxWeekHours: 37.5, otherDaysHours: 26 },
  { id: 'jari', name: 'Jari Nieminen', homeArea: 'Pasila', services: ['perussiivous', 'suursiivous', 'muuttosiivous'], petAllergy: false, shiftStart: h(8), shiftEnd: h(16), maxWeekHours: 37.5, otherDaysHours: 25 },
  { id: 'leena', name: 'Leena Koivu', homeArea: 'Töölö', services: ['perussiivous', 'ikkunanpesu'], petAllergy: true, shiftStart: h(8), shiftEnd: h(16), maxWeekHours: 37.5, otherDaysHours: 33 },
  { id: 'mikko', name: 'Mikko Salo', homeArea: 'Herttoniemi', services: ['perussiivous', 'muuttosiivous'], petAllergy: false, shiftStart: h(7), shiftEnd: h(15), maxWeekHours: 30, otherDaysHours: 22 },
  { id: 'oskari', name: 'Oskari Lind', homeArea: 'Kalasatama', services: ['perussiivous', 'ikkunanpesu'], petAllergy: false, shiftStart: h(10), shiftEnd: h(18), maxWeekHours: 25, otherDaysHours: 18 },
  { id: 'pekka', name: 'Pekka Rinne', homeArea: 'Vuosaari', services: ['perussiivous', 'ikkunanpesu', 'muuttosiivous'], petAllergy: false, shiftStart: h(7, 30), shiftEnd: h(16, 30), maxWeekHours: 37.5, otherDaysHours: 30 },
  { id: 'sanna', name: 'Sanna Heino', homeArea: 'Lauttasaari', services: ['perussiivous'], petAllergy: false, shiftStart: h(9), shiftEnd: h(14), maxWeekHours: 20, otherDaysHours: 14 },
];

export const customers: Customer[] = [
  { id: 'k1', name: 'Perhe Mäkelä', area: 'Kallio', hasPets: true, keyArrangement: 'avain siivoojalla', previousCleanerIds: ['aino', 'jari'], note: 'Koira (labradori) kotona.' },
  { id: 'k2', name: 'R. Hakala', area: 'Kalasatama', hasPets: false, keyArrangement: 'koodilukko', previousCleanerIds: ['aino', 'pekka'] },
  { id: 'k3', name: 'Perhe Lindqvist', area: 'Töölö', hasPets: false, keyArrangement: 'asiakas kotona', previousCleanerIds: ['aino'], note: 'Suursiivous ennen joulua.' },
  { id: 'k4', name: 'M. Virtala', area: 'Munkkiniemi', hasPets: false, keyArrangement: 'avain toimistolla', previousCleanerIds: ['aino'] },
  { id: 'k5', name: 'T. Rantanen', area: 'Kamppi', hasPets: false, keyArrangement: 'koodilukko', previousCleanerIds: ['jari'] },
  { id: 'k6', name: 'Perhe Saarinen', area: 'Pasila', hasPets: false, keyArrangement: 'asiakas kotona', previousCleanerIds: ['jari'] },
  { id: 'k7', name: 'A. Kettunen', area: 'Töölö', hasPets: false, keyArrangement: 'koodilukko', previousCleanerIds: ['leena'] },
  { id: 'k8', name: 'J. Peltonen', area: 'Kamppi', hasPets: false, keyArrangement: 'asiakas kotona', previousCleanerIds: ['leena'] },
  { id: 'k9', name: 'S. Laine', area: 'Herttoniemi', hasPets: false, keyArrangement: 'koodilukko', previousCleanerIds: ['mikko'] },
  { id: 'k10', name: 'Muuttaja Ojala', area: 'Itäkeskus', hasPets: false, keyArrangement: 'avain toimistolla', previousCleanerIds: [] },
  { id: 'k11', name: 'E. Heikkilä', area: 'Herttoniemi', hasPets: false, keyArrangement: 'koodilukko', previousCleanerIds: ['oskari'] },
  { id: 'k12', name: 'P. Mustonen', area: 'Herttoniemi', hasPets: false, keyArrangement: 'asiakas kotona', previousCleanerIds: ['pekka'] },
  { id: 'k13', name: 'L. Koskinen', area: 'Lauttasaari', hasPets: false, keyArrangement: 'koodilukko', previousCleanerIds: ['sanna'] },
];

const job = (
  id: string,
  customerId: string,
  service: Job['service'],
  start: number,
  duration: number,
  cleanerId: string,
): Job => ({ id, customerId, service, start, duration, cleanerId, originalCleanerId: cleanerId, status: 'assigned' });

export const jobs: Job[] = [
  // Aino – sairastuu
  job('j1', 'k1', 'perussiivous', h(8), 120, 'aino'),
  job('j2', 'k2', 'ikkunanpesu', h(10, 45), 90, 'aino'),
  job('j3', 'k3', 'suursiivous', h(13), 180, 'aino'),
  job('j4', 'k4', 'perussiivous', h(14, 30), 90, 'aino'),
  // Jari
  job('j5', 'k5', 'perussiivous', h(10, 45), 75, 'jari'),
  job('j6', 'k6', 'suursiivous', h(12, 30), 150, 'jari'),
  // Leena
  job('j7', 'k7', 'perussiivous', h(9), 120, 'leena'),
  job('j8', 'k8', 'ikkunanpesu', h(12), 120, 'leena'),
  // Mikko
  job('j9', 'k9', 'perussiivous', h(7, 30), 120, 'mikko'),
  job('j10', 'k10', 'muuttosiivous', h(10, 30), 180, 'mikko'),
  // Oskari
  job('j11', 'k11', 'perussiivous', h(12, 30), 90, 'oskari'),
  // Pekka
  job('j12', 'k12', 'perussiivous', h(8), 120, 'pekka'),
  // Sanna
  job('j13', 'k13', 'perussiivous', h(9, 30), 120, 'sanna'),
];

export function createDemoDay(): DayData {
  // Palautetaan aina syväkopio, jotta "Palauta demo" aloittaa puhtaalta pöydältä.
  return structuredClone({ dateLabel: 'Maanantai 7.12.2026', cleaners, customers, jobs, absentCleanerIds: [] });
}
