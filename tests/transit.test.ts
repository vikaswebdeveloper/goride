import { describe, expect, it } from "vitest";
import { bookingCreateSchema, transitQuery } from "@/lib/validations/trip";
import { CITIES } from "@/services/location/cities";
import { MockLocationProvider } from "@/services/location/mock.provider";
import { computeRefund } from "@/services/booking-rules";
import { businessConfig } from "@/config/site";
import { calculateTransitFare } from "@/services/transit/fare";
import { MockTransitProvider } from "@/services/transit/mock.provider";
import { vehicleSummary } from "@/services/transit/summary";
import { addDays, nowIST } from "@/utils/dates";

const loc = new MockLocationProvider();
const transit = new MockTransitProvider();
const date = addDays(nowIST().date, 10);
const place = async (id: string) => (await loc.resolve(id))!;

describe("calculateTransitFare", () => {
  const base = { mode: "TRAIN" as const, journeyType: "ONE_WAY" as const, perPersonFare: 1000, passengers: 2, convenienceFee: 49, gstRatePercent: 5 };

  it("multiplies by passengers, adds fee, then GST", () => {
    const f = calculateTransitFare(base);
    expect(f.fareAmount).toBe(2000);
    expect(f.taxableAmount).toBe(2049);
    expect(f.taxes).toBe(102.45);
    expect(f.totalAmount).toBe(2151.45);
  });

  it("doubles the fare for round trips but not the fee", () => {
    const f = calculateTransitFare({ ...base, journeyType: "ROUND_TRIP" });
    expect(f.fareAmount).toBe(4000);
    expect(f.convenienceFee).toBe(49);
  });

  it("applies coupon to the fare only, capped by maxDiscount", () => {
    const f = calculateTransitFare({ ...base, coupon: { code: "X", percentOff: 50, maxDiscount: 300 } });
    expect(f.discount).toBe(300);
    expect(f.couponCode).toBe("X");
    expect(f.totalAmount).toBe(Math.round((2049 - 300) * 1.05 * 100) / 100);
  });

  it("rejects invalid passenger counts", () => {
    expect(() => calculateTransitFare({ ...base, passengers: 0 })).toThrow();
    expect(() => calculateTransitFare({ ...base, passengers: 1.5 })).toThrow();
  });
});

describe("MockTransitProvider", () => {
  it("is deterministic for the same route and date", async () => {
    const [a, b] = [await place("delhi"), await place("mumbai")];
    expect(await transit.search("FLIGHT", a, b, date)).toEqual(await transit.search("FLIGHT", a, b, date));
  });

  it("offers flights and trains on a long route with unique ids and valid fares", async () => {
    const [a, b] = [await place("delhi"), await place("mumbai")];
    for (const mode of ["FLIGHT", "TRAIN"] as const) {
      const list = await transit.search(mode, a, b, date);
      expect(list.length).toBeGreaterThan(0);
      expect(new Set(list.map((s) => s.serviceId)).size).toBe(list.length);
      for (const s of list) {
        expect(s.mode).toBe(mode);
        expect(s.durationMins).toBeGreaterThan(0);
        expect(s.classes.length).toBeGreaterThan(0);
        expect(s.classes.every((c) => c.price > 0 && c.seatsLeft > 0)).toBe(true);
        expect(s.departTime).toMatch(/^\d{2}:\d{2}$/);
      }
    }
  });

  it("every service on every city pair is internally consistent (positive seats, sane fares, unique ids)", async () => {
    for (const mode of ["FLIGHT", "TRAIN"] as const) {
      for (const day of [date, addDays(date, 3), addDays(date, 40)]) {
        for (const a of CITIES) {
          for (const b of CITIES) {
            if (a.id === b.id) continue;
            const list = await transit.search(mode, await place(a.id), await place(b.id), day);
            expect(new Set(list.map((s) => s.serviceId)).size).toBe(list.length);
            for (const s of list) {
              expect(s.durationMins).toBeGreaterThan(0);
              expect(s.departTime).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
              expect(s.arriveTime).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
              expect(s.classes.length).toBeGreaterThan(0);
              for (const c of s.classes) {
                if (!(Number.isInteger(c.seatsLeft) && c.seatsLeft >= 1 && c.price >= 100 && c.price % 10 === 0)) throw new Error(`${mode} ${a.id}->${b.id} ${s.serviceId} ${c.code}: seats=${c.seatsLeft} price=${c.price}`);
              }
            }
          }
        }
      }
    }
  });

  it("has no flights on very short hops", async () => {
    const [a, b] = [await place("delhi"), await place("noida")];
    expect(await transit.search("FLIGHT", a, b, date)).toEqual([]);
  });

  it("flights are faster than trains over a long route", async () => {
    const [a, b] = [await place("delhi"), await place("bangalore")];
    const f = Math.min(...(await transit.search("FLIGHT", a, b, date)).map((s) => s.durationMins));
    const t = Math.min(...(await transit.search("TRAIN", a, b, date)).map((s) => s.durationMins));
    expect(f).toBeLessThan(t);
  });
});

describe("validation", () => {
  const trip = { fromId: "delhi", toId: "jaipur", journeyType: "ONE_WAY" as const, pickupDate: date, pickupTime: "00:00" };
  const customer = { passengerCount: 2, customerName: "Asha Rao", customerPhone: "9876543210", customerEmail: "asha@example.com", acceptTerms: true };

  it("train bookings need a service and class, not a car", () => {
    expect(bookingCreateSchema.safeParse({ ...trip, ...customer, transportMode: "TRAIN" }).success).toBe(false);
    expect(bookingCreateSchema.safeParse({ ...trip, ...customer, transportMode: "TRAIN", serviceId: "12951", classCode: "3A" }).success).toBe(true);
  });

  it("car bookings still need a car", () => {
    expect(bookingCreateSchema.safeParse({ ...trip, ...customer, pickupTime: "09:00" }).success).toBe(false);
    expect(bookingCreateSchema.safeParse({ ...trip, ...customer, pickupTime: "09:00", carId: "c1" }).success).toBe(true);
  });

  it("transit search skips the same-day clock check but still rejects past dates", () => {
    const today = nowIST().date;
    expect(transitQuery.safeParse({ ...trip, mode: "FLIGHT", pickupDate: today }).success).toBe(true);
    expect(transitQuery.safeParse({ ...trip, mode: "FLIGHT", pickupDate: addDays(today, -1) }).success).toBe(false);
  });
});

describe("cancellation + summary", () => {
  it("uses the stricter transit refund tiers", () => {
    const dep = new Date(Date.now() + 30 * 3_600_000); // 30h away: car => 90%, transit => 50%
    expect(computeRefund(1000, dep).refundPercent).toBe(90);
    expect(computeRefund(1000, dep, new Date(), businessConfig.transitCancellationPolicy).refundPercent).toBe(50);
  });

  it("summarises each mode", () => {
    expect(vehicleSummary({ transportMode: "CAR", car: { brand: "Hyundai", model: "Aura" } })).toBe("Hyundai Aura");
    expect(vehicleSummary({ transportMode: "FLIGHT", transitDetails: { name: "IndiGo", number: "6E-512", classLabel: "Economy" } })).toBe("IndiGo 6E-512 · Economy");
    expect(vehicleSummary({ transportMode: "TRAIN" })).toBe("Train");
  });
});
