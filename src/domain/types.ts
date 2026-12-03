// Sovelluksen tietomalli. Kaikki ajat ovat minuutteja keskiyöstä (esim. 8:30 = 510),
// jolloin aikavertailu on pelkkää kokonaislukulaskentaa.

export type Area =
  | 'Kamppi'
  | 'Töölö'
  | 'Kallio'
  | 'Pasila'
  | 'Kalasatama'
  | 'Herttoniemi'
  | 'Itäkeskus'
  | 'Vuosaari'
  | 'Lauttasaari'
  | 'Munkkiniemi';

export type Service = 'perussiivous' | 'ikkunanpesu' | 'suursiivous' | 'muuttosiivous';

/** Miten siivooja pääsee asuntoon. */
export type KeyArrangement =
  | 'koodilukko'
  | 'asiakas kotona'
  | 'avain toimistolla'
  | 'avain siivoojalla'; // avain on alkuperäisellä siivoojalla -> poikkeustilanteessa ongelma

export interface Cleaner {
  id: string;
  name: string;
  homeArea: Area; // mistä päivä alkaa, jos ei ole aiempaa kohdetta
  services: Service[];
  petAllergy: boolean;
  shiftStart: number; // työvuoron alku tänään
  shiftEnd: number; // työvuoron loppu tänään
  maxWeekHours: number; // sopimuksen mukainen viikkomaksimi
  otherDaysHours: number; // viikon muina päivinä jo tehdyt / sovitut tunnit
}

export interface Customer {
  id: string;
  name: string;
  area: Area;
  hasPets: boolean;
  keyArrangement: KeyArrangement;
  previousCleanerIds: string[]; // ketkä ovat käyneet aiemmin -> asiakas tuntee
  note?: string;
}

export type JobStatus =
  | 'assigned' // tekijä on
  | 'open' // tekijä poissa, kohde odottaa uutta tekijää
  | 'call_customer' // sopivaa tekijää ei löydy -> soitetaan asiakkaalle
  | 'rescheduled' // siirretty toiselle päivälle asiakkaan kanssa
  | 'cancelled'; // peruttu asiakkaan kanssa sovitusti

export interface Job {
  id: string;
  customerId: string;
  service: Service;
  start: number;
  duration: number; // minuutteina
  cleanerId: string | null;
  originalCleanerId: string; // kenelle kohde alun perin suunniteltiin
  status: JobStatus;
}

export interface DayData {
  dateLabel: string;
  cleaners: Cleaner[];
  customers: Customer[];
  jobs: Job[];
  absentCleanerIds: string[];
}

/** Ilmoitus, joka pitäisi lähettää (demo ei oikeasti lähetä mitään). */
export interface Notice {
  id: string;
  to: string;
  kind: 'siivoojalle' | 'asiakkaalle' | 'soitto';
  text: string;
  done: boolean;
}

export interface LogEntry {
  time: string; // kellonaika, jolloin toimenpide tehtiin demossa
  text: string;
}
