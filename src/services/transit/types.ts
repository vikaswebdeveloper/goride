import type { Place } from "@/services/location/types";

export type TransitMode = "TRAIN" | "FLIGHT";

export type TransitClass = { code: string; label: string; price: number; seatsLeft: number };

export type TransitService = {
  /** Stable per (mode, from, to, date): the server re-derives it at booking time, never trusts client prices. */
  serviceId: string;
  mode: TransitMode;
  carrier: string; // "IndiGo", "Vande Bharat Express"
  number: string; // "6E-512", "12951"
  name: string;
  departTime: string; // HH:mm local
  arriveTime: string; // HH:mm local
  arriveDayOffset: number; // 0 = same day
  durationMins: number;
  distanceKm: number;
  classes: TransitClass[];
};

/** Swap in a real train/flight inventory provider (IRCTC partner, Amadeus…) without touching callers. */
export interface TransitProvider {
  readonly name: string;
  search(mode: TransitMode, from: Place, to: Place, date: string): Promise<TransitService[]>;
}

/** What gets stored on the Booking (immutable snapshot of what the customer bought). */
export type TransitSnapshot = {
  mode: TransitMode;
  serviceId: string;
  carrier: string;
  number: string;
  name: string;
  classCode: string;
  classLabel: string;
  departTime: string;
  arriveTime: string;
  arriveDayOffset: number;
  durationMins: number;
  perPersonFare: number;
  returnDate?: string | null;
};
