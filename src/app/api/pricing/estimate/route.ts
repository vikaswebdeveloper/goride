import { z } from "zod";
import { ok, parseBody, route } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { selectionFields, tripFields, validateSelection, validateTripRules } from "@/lib/validations/trip";
import { quoteCar } from "@/services/pricing.service";
import { quoteTransit } from "@/services/transit/transit.service";

const schema = z
  .object({
    ...tripFields,
    ...selectionFields,
    passengerCount: z.coerce.number().int().min(1).max(20).optional(),
    couponCode: z.string().trim().toUpperCase().max(32).optional().or(z.literal("").transform(() => undefined)),
  })
  .superRefine((v, ctx) => { validateTripRules(v, ctx); validateSelection(v, ctx); });

/** POST /api/pricing/estimate – server-side fare for one car / train / flight selection (used by checkout). */
export const POST = route(async (req) => {
  rateLimit(`estimate:${clientIp(req)}`, 60, 60_000);
  const { carId, serviceId, classCode, passengerCount, couponCode, ...trip } = await parseBody(req, schema);
  if (trip.transportMode !== "CAR") {
    const q = await quoteTransit(trip.transportMode, trip, serviceId!, classCode!, passengerCount ?? 1, couponCode);
    return ok({ from: q.from, to: q.to, fare: q.fare, isEstimate: false });
  }
  const q = await quoteCar(trip, carId!, couponCode);
  return ok({
    from: q.from, to: q.to, route: q.route, fare: q.fare,
    car: { id: q.car.id, brand: q.car.brand, model: q.car.model, category: q.car.category, seatingCapacity: q.car.seatingCapacity, imageUrl: q.car.imageUrl },
    isEstimate: q.route.isEstimate,
  });
});
