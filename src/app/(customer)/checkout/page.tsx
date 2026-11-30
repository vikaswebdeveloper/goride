import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { CheckoutClient } from "@/components/booking/checkout-client";
import { buttonVariants } from "@/components/ui/button";
import { requireUserPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { selectionFields, tripFields, validateSelection, validateTripRules } from "@/lib/validations/trip";
import { isMockPayments, paymentsConfigured } from "@/services/payment/provider";
import { quoteCar } from "@/services/pricing.service";
import { quoteTransit } from "@/services/transit/transit.service";

export const metadata: Metadata = { title: "Review & pay" };

const schema = z
  .object({ ...tripFields, ...selectionFields })
  .superRefine((v, ctx) => { validateTripRules(v, ctx); validateSelection(v, ctx); });

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const user = await requireUserPage(`/checkout?${new URLSearchParams(raw as Record<string, string>)}`);
  const parsed = schema.safeParse(raw);

  if (!parsed.success) return <Problem message="This booking link is incomplete or has expired. Please search again." />;
  const { carId, serviceId, classCode, ...trip } = parsed.data;

  type Props = React.ComponentProps<typeof CheckoutClient>;
  let props: Props;
  try {
    const common = { user: { name: user.name, email: user.email, phone: user.phone }, mockPayments: isMockPayments() };
    if (trip.transportMode === "CAR") {
      const q = await quoteCar(trip, carId!);
      props = {
        ...common, trip, carId, car: q.car, fromLabel: q.from.label, toLabel: q.to.label,
        distanceKm: q.route.distanceKm, durationMins: q.route.durationMins, isEstimate: q.route.isEstimate, initialFare: q.fare,
      };
    } else {
      const q = await quoteTransit(trip.transportMode, trip, serviceId!, classCode!);
      props = {
        ...common, trip, transit: { serviceId: serviceId!, classCode: classCode!, snapshot: q.snapshot, seatsLeft: q.cls.seatsLeft },
        fromLabel: q.from.label, toLabel: q.to.label,
        distanceKm: q.service.distanceKm, durationMins: q.service.durationMins, isEstimate: false, initialFare: q.fare,
      };
    }
  } catch (e) {
    if (e instanceof AppError) return <Problem message={e.message} />;
    throw e;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Review &amp; pay</h1>
      {!paymentsConfigured() && (
        <p className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Online payments are not configured on this server yet (set the Razorpay test keys). You can review the booking, but payment will not start.
        </p>
      )}
      <CheckoutClient {...props} />
    </div>
  );
}

function Problem({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">Can&apos;t continue with this booking</h1>
      <p className="mt-2 text-muted-foreground">{message}</p>
      <Link href="/" className={buttonVariants({ size: "lg" }) + " mt-6"}>Search again</Link>
    </div>
  );
}
