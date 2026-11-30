import { haversineKm } from "@/services/location/mock.provider";
import type { Place } from "@/services/location/types";
import type { TransitClass, TransitMode, TransitProvider, TransitService } from "./types";

// Deterministic mock timetable: the same (mode, from, to, date) always yields the same services,
// so the booking step can re-derive and verify what the customer picked.

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const hhmm = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
const round10 = (n: number) => Math.round(n / 10) * 10;

const AIRLINES = [
  { name: "IndiGo", code: "6E", factor: 1.0 },
  { name: "Air India", code: "AI", factor: 1.18 },
  { name: "Akasa Air", code: "QP", factor: 0.95 },
  { name: "SpiceJet", code: "SG", factor: 0.92 },
  { name: "Air India Express", code: "IX", factor: 0.97 },
];

const TRAINS = [
  { name: "Vande Bharat Express", speed: 82, premium: true },
  { name: "Rajdhani Express", speed: 76, premium: true },
  { name: "Shatabdi Express", speed: 70, premium: true },
  { name: "Superfast Express", speed: 58, premium: false },
  { name: "Duronto Express", speed: 64, premium: false },
  { name: "Mail / Express", speed: 48, premium: false },
];

const TRAIN_CLASSES = [
  { code: "SL", label: "Sleeper", perKm: 0.6 },
  { code: "3A", label: "AC 3 Tier", perKm: 1.55 },
  { code: "2A", label: "AC 2 Tier", perKm: 2.2 },
  { code: "1A", label: "AC First", perKm: 3.6 },
];

function flights(from: Place, to: Place, date: string, id: string): TransitService[] {
  const air = haversineKm(from, to);
  if (air < 250) return []; // not worth flying
  const durationMins = Math.round((air / 780) * 60 + 45); // cruise + taxi/climb/descent
  const count = Math.min(5, 2 + Math.floor(air / 600));
  return Array.from({ length: count }, (_, i) => {
    const h = hash(`${id}|${date}|F${i}`);
    const airline = AIRLINES[(h + i) % AIRLINES.length];
    const dep = 5 * 60 + Math.floor(((i + (h % 7) / 10) * 17 * 60) / count / 15) * 15;
    const arr = dep + durationMins;
    const demand = 1 + ((h >>> 4) % 35) / 100; // 1.00–1.34
    const economy = round10((1500 + air * 3.1) * airline.factor * demand);
    const classes: TransitClass[] = [
      { code: "ECO", label: "Economy", price: economy, seatsLeft: 3 + (h % 40) },
      { code: "BUS", label: "Business", price: round10(economy * 2.9), seatsLeft: 1 + (h % 6) },
    ];
    const number = `${airline.code}-${100 + (h % 880)}`;
    return {
      serviceId: number, mode: "FLIGHT" as const, carrier: airline.name, number, name: airline.name,
      departTime: hhmm(dep), arriveTime: hhmm(arr), arriveDayOffset: Math.floor(arr / 1440),
      durationMins, distanceKm: Math.round(air), classes,
    };
  }).sort((a, b) => a.departTime.localeCompare(b.departTime));
}

function trains(from: Place, to: Place, date: string, id: string): TransitService[] {
  const rail = Math.round(haversineKm(from, to) * 1.28);
  if (rail < 80) return [];
  const count = Math.min(5, 2 + Math.floor(rail / 400));
  const picks = TRAINS.filter((t) => rail < 350 ? t.speed >= 48 : true);
  return Array.from({ length: count }, (_, i) => {
    const h = hash(`${id}|${date}|T${i}`);
    const t = picks[(h + i) % picks.length];
    const durationMins = Math.round(((rail / t.speed) * 60 + 20) / 5) * 5;
    const dep = ((i * 4 * 60 + 40 + (h % 8) * 15) % 1440);
    const arr = dep + durationMins;
    const number = String(10000 + (h % 12000));
    const classes: TransitClass[] = TRAIN_CLASSES
      // Premium day trains have no sleeper; short hops have no 1A.
      .filter((c) => !(t.premium && c.code === "SL") && !(rail < 400 && c.code === "1A"))
      .map((c) => ({
        code: c.code, label: t.premium && c.code === "3A" ? "Chair Car" : c.label,
        price: round10(Math.max(c.code === "SL" ? 145 : 280, rail * c.perKm * (t.premium ? 1.3 : 1) + 40)),
        seatsLeft: ((h >>> (c.code.length + 3)) % 90) + (c.code === "SL" ? 8 : 0) + 2,
      }));
    return {
      serviceId: number, mode: "TRAIN" as const, carrier: "Indian Railways", number, name: t.name,
      departTime: hhmm(dep), arriveTime: hhmm(arr), arriveDayOffset: Math.floor(arr / 1440),
      durationMins, distanceKm: rail, classes,
    };
  }).sort((a, b) => a.departTime.localeCompare(b.departTime));
}

export class MockTransitProvider implements TransitProvider {
  readonly name = "mock";

  async search(mode: TransitMode, from: Place, to: Place, date: string): Promise<TransitService[]> {
    const id = `${mode}|${from.id}|${to.id}`;
    const list = mode === "FLIGHT" ? flights(from, to, date, id) : trains(from, to, date, id);
    // De-duplicate service numbers (hash collisions) so serviceId is unique.
    const seen = new Set<string>();
    return list.filter((s) => !seen.has(s.serviceId) && seen.add(s.serviceId));
  }
}
