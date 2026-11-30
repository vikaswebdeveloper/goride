import type { TransitSnapshot } from "./types";

type Summarizable = {
  transportMode: "CAR" | "TRAIN" | "FLIGHT";
  car?: { brand: string; model: string } | null;
  transitDetails?: unknown;
};

export function transitOf(b: { transitDetails?: unknown }): TransitSnapshot | null {
  return b.transitDetails && typeof b.transitDetails === "object" ? (b.transitDetails as TransitSnapshot) : null;
}

/** One-line description of what was booked: "Hyundai Aura", "IndiGo 6E-512 · Economy", "Vande Bharat Express 12951 · AC 3 Tier". */
export function vehicleSummary(b: Summarizable): string {
  if (b.transportMode === "CAR") return b.car ? `${b.car.brand} ${b.car.model}` : "Cab";
  const t = transitOf(b);
  return t ? `${t.name} ${t.number} · ${t.classLabel}` : b.transportMode === "TRAIN" ? "Train" : "Flight";
}
