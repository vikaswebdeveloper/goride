import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays, nowIST } from "@/utils/dates";
import { cancelBooking, createBooking, getOwnedBooking } from "@/services/booking.service";
import { createOrderForBooking, verifyPayment } from "@/services/payment.service";
import { MockPaymentProvider } from "@/services/payment/mock.provider";
import { compareModes } from "@/services/transit/compare";
import { quoteTransit, searchTransit } from "@/services/transit/transit.service";
import type { BookingCreateInput } from "@/lib/validations/trip";

const mock = new MockPaymentProvider();
const date = (n: number) => addDays(nowIST().date, n);
let alice: SessionUser;
let sedanId: string;

const trip = (o: Record<string, unknown> = {}) => ({ fromId: "delhi", toId: "mumbai", journeyType: "ONE_WAY" as const, pickupDate: date(10), ...o });

async function firstService(mode: "FLIGHT" | "TRAIN", t = trip()) {
  const { services } = await searchTransit(mode, t);
  const s = services[0];
  return { s, c: s.classes[0] };
}

async function input(mode: "FLIGHT" | "TRAIN", o: Partial<BookingCreateInput> = {}): Promise<BookingCreateInput> {
  const { s, c } = await firstService(mode);
  return {
    ...trip(), transportMode: mode, pickupTime: "00:00", serviceId: s.serviceId, classCode: c.code,
    passengerCount: 2, customerName: "Asha Rao", customerPhone: "+919876543210", customerEmail: "asha@example.com", acceptTerms: true, ...o,
  } as BookingCreateInput;
}

beforeAll(async () => {
  expect(process.env.DATABASE_URL).toContain("goride_test");
  const u = await prisma.user.upsert({ where: { email: "tr-alice@test.local" }, update: {}, create: { email: "tr-alice@test.local", name: "tr-alice", passwordHash: "x" } });
  alice = { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role };
  sedanId = (await prisma.car.findFirstOrThrow({ where: { category: "SEDAN" } })).id;
});

beforeEach(async () => {
  await prisma.webhookEvent.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.booking.deleteMany();
});

afterAll(() => prisma.$disconnect());

describe("train / flight booking creation", () => {
  it.each(["FLIGHT", "TRAIN"] as const)("creates a %s booking with a server-computed fare and no car", async (mode) => {
    const inp = await input(mode);
    const q = await quoteTransit(mode, trip(), inp.serviceId!, inp.classCode!, 2);
    const b = await createBooking(alice, inp);
    expect(b.carId).toBeNull();
    expect(b.transportMode).toBe(mode);
    expect(b.bookingStatus).toBe("PENDING_PAYMENT");
    expect(Number(b.totalAmount)).toBe(q.fare.totalAmount);
    expect(b.pickupTime).toBe(q.service.departTime);
    expect(b.transitDetails).toMatchObject({ mode, serviceId: inp.serviceId, classCode: inp.classCode, perPersonFare: q.cls.price });
    expect(b.holdExpiresAt!.getTime()).toBeGreaterThan(Date.now());
  });

  it("ignores any client-supplied price (only ids are read)", async () => {
    const inp = { ...(await input("FLIGHT")), totalAmount: 1, perPersonFare: 1 } as BookingCreateInput;
    const b = await createBooking(alice, inp);
    expect(Number(b.totalAmount)).toBeGreaterThan(1000);
  });

  it("doubles the fare for a round trip", async () => {
    const one = await createBooking(alice, await input("TRAIN"));
    const rt = await createBooking(alice, await input("TRAIN", { journeyType: "ROUND_TRIP", returnDate: date(13) }));
    expect(Number(rt.baseFare)).toBe(Number(one.baseFare) * 2);
    expect(rt.returnDate).not.toBeNull();
  });

  it("rejects too many passengers, unknown services and unknown classes", async () => {
    await expect(createBooking(alice, await input("FLIGHT", { passengerCount: 7 }))).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(createBooking(alice, await input("FLIGHT", { serviceId: "ZZ-000" }))).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await expect(createBooking(alice, await input("FLIGHT", { classCode: "NOPE" }))).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  it("rejects a flight on a route with no service", async () => {
    await expect(quoteTransit("FLIGHT", trip({ toId: "noida" }), "6E-100", "ECO")).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  it("does not use up cab fleet inventory", async () => {
    await prisma.fleetInventory.update({ where: { category: "SEDAN" }, data: { dailyCapacity: 1 } });
    await createBooking(alice, await input("FLIGHT"));
    const car = await createBooking(alice, {
      ...trip(), transportMode: "CAR", pickupTime: "09:00", carId: sedanId, passengerCount: 2,
      customerName: "Asha Rao", customerPhone: "+919876543210", customerEmail: "asha@example.com", acceptTerms: true,
    } as BookingCreateInput);
    expect(car.carId).toBe(sedanId);
  });

  it("hides services that depart inside the minimum lead time", async () => {
    const { services } = await searchTransit("FLIGHT", trip({ pickupDate: nowIST().date }));
    const nowMin = nowIST().minutes;
    for (const s of services) {
      const [h, m] = s.departTime.split(":").map(Number);
      expect(h * 60 + m).toBeGreaterThanOrEqual(nowMin + 120);
    }
  });
});

describe("train / flight payment and cancellation", () => {
  it("confirms after a valid signature and exposes the booking to its owner only", async () => {
    const b = await createBooking(alice, await input("FLIGHT"));
    const order = await createOrderForBooking(alice, b.id);
    const paymentId = "pay_transit1";
    const r = await verifyPayment(alice, { orderId: order.orderId, paymentId, signature: mock.sign(order.orderId, paymentId) });
    expect(r.outcome).toBe("confirmed");
    const got = await getOwnedBooking(alice, b.id);
    expect(got.bookingStatus).toBe("CONFIRMED");
    expect(got.car).toBeNull();
  });

  it("refunds 85% when cancelled well ahead (transit policy), where a cab would refund 90%", async () => {
    const b = await createBooking(alice, await input("TRAIN"));
    const order = await createOrderForBooking(alice, b.id);
    await verifyPayment(alice, { orderId: order.orderId, paymentId: "pay_transit2", signature: mock.sign(order.orderId, "pay_transit2") });
    const { booking, refund } = await cancelBooking(alice, b.id);
    expect(booking.bookingStatus).toBe("CANCELLED");
    expect(refund!.refundPercent).toBe(85);
    expect(refund!.refundAmount).toBe(Math.floor(Number(b.totalAmount) * 85) / 100);
  });
});

describe("mode comparison", () => {
  it("returns car, train and flight summaries with sensible values", async () => {
    const modes = await compareModes({ ...trip(), pickupTime: "00:00" });
    expect(modes.map((m) => m.mode)).toEqual(["CAR", "TRAIN", "FLIGHT"]);
    const flight = modes.find((m) => m.mode === "FLIGHT")!;
    const train = modes.find((m) => m.mode === "TRAIN")!;
    expect(flight.available && train.available).toBe(true);
    expect(flight.fastestMins!).toBeLessThan(train.fastestMins!);
    expect(flight.href).toContain("/transit?");
    expect(modes[0].href).toContain("/cars?");
  });

  it("marks flights unavailable on short routes without throwing", async () => {
    const modes = await compareModes({ ...trip({ toId: "noida", fromId: "delhi" }), pickupTime: "00:00" });
    expect(modes.find((m) => m.mode === "FLIGHT")!.available).toBe(false);
  });
});
