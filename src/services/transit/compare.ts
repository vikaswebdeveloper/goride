import { quoteTrip } from "@/services/pricing.service";
import type { TripInput } from "@/lib/validations/trip";
import { searchTransit } from "./transit.service";

export type ModeSummary = {
  mode: "CAR" | "TRAIN" | "FLIGHT";
  available: boolean;
  /** Lowest price: per car for CAR, per person for TRAIN / FLIGHT. */
  fromPrice?: number;
  priceUnit: "car" | "person";
  /** Fastest travel time in minutes (station/airport transfers not included). */
  fastestMins?: number;
  options?: number;
  href: string;
};

type Trip = Pick<TripInput, "fromId" | "toId" | "journeyType" | "pickupDate" | "returnDate" | "pickupTime">;

function params(trip: Trip, time: string) {
  const p = new URLSearchParams({ fromId: trip.fromId, toId: trip.toId, journeyType: trip.journeyType, pickupDate: trip.pickupDate, pickupTime: time });
  if (trip.returnDate) p.set("returnDate", trip.returnDate);
  return p;
}

/** Side-by-side cheapest / fastest per mode for one route + date. Never throws; a failing mode is just unavailable. */
export async function compareModes(trip: Trip): Promise<ModeSummary[]> {
  const carTime = trip.pickupTime === "00:00" ? "07:00" : trip.pickupTime;

  const transit = (mode: "TRAIN" | "FLIGHT"): Promise<ModeSummary> =>
    searchTransit(mode, trip)
      .then(({ services }): ModeSummary => {
        const prices = services.flatMap((s) => s.classes.map((c) => c.price));
        const p = params(trip, "00:00");
        p.set("mode", mode);
        return {
          mode, priceUnit: "person", available: services.length > 0, options: services.length,
          fromPrice: prices.length ? Math.min(...prices) : undefined,
          fastestMins: services.length ? Math.min(...services.map((s) => s.durationMins)) : undefined,
          href: `/transit?${p}`,
        };
      })
      .catch((): ModeSummary => ({ mode, priceUnit: "person", available: false, href: "/" }));

  const car: Promise<ModeSummary> = quoteTrip({ ...trip, transportMode: "CAR", pickupTime: carTime })
    .then((r): ModeSummary => ({
      mode: "CAR", priceUnit: "car", available: r.quotes.length > 0, options: r.quotes.length,
      fromPrice: r.quotes.length ? Math.min(...r.quotes.map((q) => q.fare.totalAmount)) : undefined,
      fastestMins: r.route.durationMins,
      href: `/cars?${params(trip, carTime)}`,
    }))
    .catch((): ModeSummary => ({ mode: "CAR", priceUnit: "car", available: false, href: "/" }));

  return Promise.all([car, transit("TRAIN"), transit("FLIGHT")]);
}
