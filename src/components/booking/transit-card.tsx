import { ArrowRight, Plane, TrainFront } from "lucide-react";
import Link from "next/link";
import { TransitPhoto } from "./transit-photo";
import { buttonVariants } from "@/components/ui/button";
import type { TransitService } from "@/services/transit/types";
import { formatDuration, formatTimeDisplay } from "@/utils/dates";
import { formatINR } from "@/utils/money";

export function TransitCard({ service, bookHref }: { service: TransitService; bookHref: (classCode: string) => string }) {
  const Icon = service.mode === "FLIGHT" ? Plane : TrainFront;
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-soft transition hover:shadow-lift sm:p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <TransitPhoto mode={service.mode} name={service.mode === "FLIGHT" ? service.carrier : service.name} className="w-full sm:w-36" />
        <div className="min-w-44">
          <p className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" /> {service.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{service.number}{service.mode === "TRAIN" ? " · Indian Railways" : ""}</p>
        </div>
        <div className="flex flex-1 items-center gap-3 text-center">
          <p className="text-xl font-bold tabular-nums">{formatTimeDisplay(service.departTime)}</p>
          <div className="flex min-w-24 flex-1 flex-col items-center text-xs text-muted-foreground">
            <span>{formatDuration(service.durationMins)}</span>
            <span className="my-1 h-px w-full bg-border" />
            <span className="flex items-center gap-1">~{service.distanceKm} km <ArrowRight className="size-3" /></span>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{formatTimeDisplay(service.arriveTime)}</p>
            {service.arriveDayOffset > 0 && <p className="text-xs font-medium text-amber-600">+{service.arriveDayOffset} day</p>}
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-2 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {service.classes.map((c) => (
          <div key={c.code} className="flex items-center justify-between gap-3 rounded-xl border bg-background p-3">
            <div>
              <p className="text-sm font-semibold">{c.label}</p>
              <p className={c.seatsLeft <= 5 ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>{c.seatsLeft <= 5 ? `Only ${c.seatsLeft} left` : `${c.seatsLeft} seats`}</p>
            </div>
            <div className="text-right">
              <p className="font-bold tabular-nums">{formatINR(c.price)}</p>
              <Link href={bookHref(c.code)} className={buttonVariants({ size: "sm" }) + " mt-1 h-7 rounded-lg px-3 text-xs"}>Book</Link>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
