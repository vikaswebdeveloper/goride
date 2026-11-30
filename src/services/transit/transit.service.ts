import { businessConfig } from "@/config/site";
import { AppError } from "@/lib/errors";
import type { TripInput } from "@/lib/validations/trip";
import { resolveRoute } from "@/services/location.service";
import type { Place } from "@/services/location/types";
import { loadCoupon } from "@/services/pricing.service";
import { prisma } from "@/lib/prisma";
import { pickupInstant } from "@/utils/dates";
import { calculateTransitFare, type TransitFare } from "./fare";
import { MockTransitProvider } from "./mock.provider";
import type { TransitMode, TransitProvider, TransitService, TransitSnapshot } from "./types";

export type { TransitFare } from "./fare";
export type { TransitMode, TransitService, TransitSnapshot } from "./types";

let provider: TransitProvider | undefined;
export function getTransitProvider(): TransitProvider {
  return (provider ??= new MockTransitProvider());
}

type TransitTrip = Pick<TripInput, "fromId" | "toId" | "journeyType" | "pickupDate" | "returnDate">;

async function placesFor(trip: TransitTrip): Promise<{ from: Place; to: Place }> {
  const { from, to } = await resolveRoute(trip.fromId, trip.toId);
  return { from, to };
}

/** Services still bookable: departure must respect the minimum lead time. */
function bookable(services: TransitService[], date: string, now = new Date()) {
  const cutoff = now.getTime() + businessConfig.minLeadHours * 3_600_000;
  return services.filter((s) => pickupInstant(date, s.departTime).getTime() >= cutoff);
}

export async function searchTransit(mode: TransitMode, trip: TransitTrip) {
  const { from, to } = await placesFor(trip);
  const all = await getTransitProvider().search(mode, from, to, trip.pickupDate);
  return { from, to, services: bookable(all, trip.pickupDate) };
}

export type TransitSelection = {
  from: Place; to: Place;
  service: TransitService;
  cls: TransitService["classes"][number];
  snapshot: TransitSnapshot;
};

/** Re-derives the chosen service server-side; the client only ever sends ids. */
export async function selectTransit(mode: TransitMode, trip: TransitTrip, serviceId: string, classCode: string): Promise<TransitSelection> {
  const { from, to, services } = await searchTransit(mode, trip);
  const service = services.find((s) => s.serviceId === serviceId);
  if (!service) throw new AppError("UNAVAILABLE", `That ${mode === "FLIGHT" ? "flight" : "train"} is no longer available for your date. Please search again.`);
  const cls = service.classes.find((c) => c.code === classCode);
  if (!cls || cls.seatsLeft < 1) throw new AppError("UNAVAILABLE", "That class is sold out. Please choose another.");
  return {
    from, to, service, cls,
    snapshot: {
      mode, serviceId: service.serviceId, carrier: service.carrier, number: service.number, name: service.name,
      classCode: cls.code, classLabel: cls.label, departTime: service.departTime, arriveTime: service.arriveTime,
      arriveDayOffset: service.arriveDayOffset, durationMins: service.durationMins, perPersonFare: cls.price,
      returnDate: trip.returnDate ?? null,
    },
  };
}

export async function transitFare(mode: TransitMode, trip: TransitTrip, perPersonFare: number, passengers: number, couponCode?: string): Promise<TransitFare> {
  const coupon = await loadCoupon(prisma, couponCode);
  return calculateTransitFare({
    mode, journeyType: trip.journeyType, perPersonFare, passengers,
    convenienceFee: businessConfig.transitConvenienceFee[mode],
    gstRatePercent: businessConfig.gstRatePercent, coupon,
  });
}

/** Checkout page + estimate API: one priced selection. */
export async function quoteTransit(mode: TransitMode, trip: TransitTrip, serviceId: string, classCode: string, passengers = 1, couponCode?: string) {
  if (passengers > businessConfig.maxTransitPassengers) {
    throw new AppError("VALIDATION_ERROR", `You can book up to ${businessConfig.maxTransitPassengers} passengers at a time.`, { passengerCount: [`Maximum ${businessConfig.maxTransitPassengers} passengers`] });
  }
  const sel = await selectTransit(mode, trip, serviceId, classCode);
  if (passengers > sel.cls.seatsLeft) throw new AppError("UNAVAILABLE", `Only ${sel.cls.seatsLeft} seats left in this class.`, { passengerCount: [`Only ${sel.cls.seatsLeft} seats left`] });
  return { ...sel, fare: await transitFare(mode, trip, sel.cls.price, passengers, couponCode) };
}
