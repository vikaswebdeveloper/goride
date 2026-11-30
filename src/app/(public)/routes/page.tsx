import type { Metadata } from "next";
import { RouteCard } from "@/components/booking/route-card";
import { routePhotoFor } from "@/config/route-photos";
import { getPopularRoutes } from "@/services/catalog.service";

export const metadata: Metadata = { title: "Outstation routes" };

export default async function RoutesPage() {
  const routes = await getPopularRoutes();
  const credits = routes.flatMap((r) => {
    const p = routePhotoFor(r);
    return p?.credit && p.landmark ? [{ id: r.id, landmark: p.landmark, city: r.toCity, credit: p.credit }] : [];
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Outstation routes</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Pick a popular route to pre-fill your search, or head home and enter any two cities. Prices are indicative one-way starting fares including GST, excluding tolls.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {routes.map((r) => <RouteCard key={r.id} route={r} />)}
      </div>
      {credits.length > 0 && (
        <section aria-labelledby="credits-h" className="mt-12 border-t pt-6">
          <h2 id="credits-h" className="text-sm font-semibold">Photo credits</h2>
          <ul className="mt-2 grid gap-x-8 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
            {credits.map((c) => (
              <li key={c.id}>
                {c.landmark}, {c.city}: <a href={c.credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">photo by {c.credit.author}</a>{" "}
                / <a href={c.credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">{c.credit.license}</a>, via Wikimedia Commons
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
