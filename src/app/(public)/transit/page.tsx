import { AlertTriangle, ArrowRight, Info, Plane, TrainFront } from "lucide-react";
import type { Metadata } from "next";
import { z } from "zod";
import { ModeCompare } from "@/components/booking/mode-compare";
import { SearchCard } from "@/components/booking/search-card";
import { TransitCard } from "@/components/booking/transit-card";
import { AppError } from "@/lib/errors";
import { transitQuery } from "@/lib/validations/trip";
import { compareModes } from "@/services/transit/compare";
import { searchTransit } from "@/services/transit/transit.service";
import { formatDateDisplay } from "@/utils/dates";

export const metadata: Metadata = { title: "Trains & flights" };

type SP = Record<string, string | string[] | undefined>;

export default async function TransitPage({ searchParams }: { searchParams: Promise<SP> }) {
  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const parsed = transitQuery.safeParse(raw);

  if (!parsed.success) {
    const messages = Object.values(z.flattenError(parsed.error).fieldErrors).flat() as string[];
    return (
      <Shell>
        <Notice title="Please check your search" lines={messages.length ? messages : ["Choose where you are going and a date."]} />
        <div className="mt-6"><SearchCard defaults={{ mode: raw.mode === "FLIGHT" ? "FLIGHT" : "TRAIN" }} /></div>
      </Shell>
    );
  }

  const { mode, fromId, toId, journeyType, pickupDate, returnDate } = parsed.data;
  const trip = { fromId, toId, journeyType, pickupDate, returnDate };
  let result, modes;
  try {
    [result, modes] = await Promise.all([searchTransit(mode, trip), compareModes({ ...trip, pickupTime: "00:00" })]);
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    return (
      <Shell>
        <Notice title="We couldn't search that trip" lines={[e.message]} />
        <div className="mt-6"><SearchCard defaults={{ mode }} /></div>
      </Shell>
    );
  }

  const { from, to, services } = result;
  const Icon = mode === "FLIGHT" ? Plane : TrainFront;
  const noun = mode === "FLIGHT" ? "flight" : "train";
  const base = new URLSearchParams({ transportMode: mode, fromId, toId, journeyType, pickupDate, pickupTime: "00:00" });
  if (returnDate) base.set("returnDate", returnDate);

  return (
    <Shell>
      <div className="mb-6">
        <SearchCard compact defaults={{ mode, from, to, journeyType, pickupDate, returnDate }} />
      </div>

      <ModeCompare modes={modes} current={mode} />

      <div className="mb-5">
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight">
          {from.name} <ArrowRight className="size-5 text-primary" /> {to.name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {journeyType === "ROUND_TRIP" ? "Round trip" : "One way"} · {formatDateDisplay(pickupDate)}{returnDate ? ` – ${formatDateDisplay(returnDate)}` : ""}
          {journeyType === "ROUND_TRIP" ? " · fare shown is per person, per journey" : " · fare shown is per person"}
        </p>
      </div>

      <p className="mb-5 flex items-start gap-2 rounded-xl border border-primary/20 bg-accent px-4 py-3 text-sm text-accent-foreground">
        <Info className="mt-0.5 size-4 shrink-0" /> Demo timetable and fares for illustration, not live {noun} inventory. Taxes and a convenience fee are added at checkout.
      </p>

      {services.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <Icon className="mb-3 size-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No {noun}s available</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">There are no {noun}s for this route on this date. Try another date, or compare the other travel options above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{services.length} {noun}{services.length > 1 ? "s" : ""} found</p>
          {services.map((s) => (
            <TransitCard key={s.serviceId} service={s} bookHref={(classCode) => `/checkout?${new URLSearchParams({ ...Object.fromEntries(base), serviceId: s.serviceId, classCode })}`} />
          ))}
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</div>;
}

function Notice({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
      <div>
        <p className="font-semibold">{title}</p>
        <ul className="mt-1 list-inside list-disc text-muted-foreground">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </div>
    </div>
  );
}
