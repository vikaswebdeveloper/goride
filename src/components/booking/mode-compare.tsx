import { CarFront, Plane, TrainFront } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ModeSummary } from "@/services/transit/compare";
import { formatDuration } from "@/utils/dates";
import { formatINR } from "@/utils/money";

const meta = { CAR: { label: "Cab", Icon: CarFront }, TRAIN: { label: "Train", Icon: TrainFront }, FLIGHT: { label: "Flight", Icon: Plane } } as const;

export function ModeCompare({ modes, current }: { modes: ModeSummary[]; current: ModeSummary["mode"] }) {
  const priced = modes.filter((m) => m.available && m.fromPrice != null);
  const cheapest = priced.length > 1 ? priced.reduce((a, b) => (a.fromPrice! <= b.fromPrice! ? a : b)).mode : null;
  const fastest = priced.length > 1 ? priced.reduce((a, b) => (a.fastestMins! <= b.fastestMins! ? a : b)).mode : null;

  return (
    <section aria-label="Compare ways to travel" className="mb-6">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Compare ways to travel</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {modes.map((m) => {
          const { label, Icon } = meta[m.mode];
          const body = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold"><Icon className="size-5 text-primary" /> {label}</span>
                <span className="flex gap-1">
                  {cheapest === m.mode && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Cheapest</span>}
                  {fastest === m.mode && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700">Fastest</span>}
                </span>
              </div>
              {m.available && m.fromPrice != null ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  from <b className="text-lg text-foreground">{formatINR(m.fromPrice)}</b> /{m.priceUnit}
                  <span className="block">{m.fastestMins ? `~${formatDuration(m.fastestMins)}` : ""} · {m.options} option{m.options === 1 ? "" : "s"}</span>
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Not available for this route / date</p>
              )}
            </>
          );
          const cls = cn(
            "block rounded-2xl border bg-card p-4 shadow-soft transition",
            m.mode === current && "border-primary ring-2 ring-primary/20",
            m.available && m.mode !== current && "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift",
            !m.available && "opacity-60",
          );
          return m.available && m.mode !== current
            ? <Link key={m.mode} href={m.href} className={cls}>{body}</Link>
            : <div key={m.mode} className={cls} aria-current={m.mode === current ? "true" : undefined}>{body}</div>;
        })}
      </div>
    </section>
  );
}
