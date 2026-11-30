import Link from "next/link";
import { ArrowRight, Headset, PartyPopper, Quote, Scale, Search, ShieldCheck, Sofa, Star, Tag, UserCheck, Wallet } from "lucide-react";
import { InterestTiles } from "@/components/explore/interest-tiles";
import { SearchCard } from "@/components/booking/search-card";
import { RouteCard } from "@/components/booking/route-card";
import { CatalogCarCard } from "@/components/cars/catalog-car-card";
import { siteConfig } from "@/config/site";
import { getCatalogCars, getPopularRoutes } from "@/services/catalog.service";
import { getLocationProvider } from "@/services/location.service";

const why = [
  { icon: Tag, title: "Transparent pricing", text: "Full fare breakdown upfront. No hidden charges, ever." },
  { icon: UserCheck, title: "Verified drivers", text: "Background-checked, experienced highway drivers." },
  { icon: Sofa, title: "Comfortable vehicles", text: "Clean, well-maintained, air-conditioned cars." },
  { icon: ShieldCheck, title: "Secure payments", text: "Pay safely with UPI, cards or netbanking via Razorpay." },
  { icon: Headset, title: "24/7 support", text: "Real people on call whenever you need help on the road." },
];

const steps = [
  { icon: Search, title: "Search your trip", text: "Pick a route and date, then choose cab, train or flight." },
  { icon: Scale, title: "Compare & choose", text: "See fares, timings and seats side by side and pick what suits you." },
  { icon: Wallet, title: "Pay securely", text: "Confirm instantly with UPI, cards or netbanking at checkout." },
  { icon: PartyPopper, title: "Travel with ease", text: "Your ride or ticket is ready. Show up and enjoy the journey." },
];

const testimonials = [
  { name: "Priya S.", city: "Delhi", text: "Booked Delhi to Jaipur in two minutes. The fare matched exactly what was quoted and the driver was on time." },
  { name: "Rahul M.", city: "Pune", text: "Clean Ertiga, polite driver, smooth highway drive with the family. Will use again for Mumbai trips." },
  { name: "Ananya K.", city: "Bengaluru", text: "Loved the clear breakdown before paying. Mysore weekend trip was hassle-free." },
];

export default async function HomePage({ searchParams }: { searchParams: Promise<{ fromId?: string; toId?: string }> }) {
  const sp = await searchParams;
  const provider = getLocationProvider();
  const [routes, cars, from, to] = await Promise.all([
    getPopularRoutes(),
    getCatalogCars(),
    sp.fromId ? provider.resolve(sp.fromId) : null,
    sp.toId ? provider.resolve(sp.toId) : null,
  ]);
  // One card per category for the "Popular cars" row.
  const popular = Object.values(Object.fromEntries(cars.map((c) => [c.category, c]))).slice(0, 4);

  return (
    <>
      <section className="relative isolate overflow-visible">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-accent via-background to-background" />
        <div className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_50%_at_70%_0%,oklch(0.55_0.21_262/0.12),transparent)]" />
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 sm:pt-20">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-primary shadow-soft">
              <span className="size-1.5 rounded-full bg-primary" /> Outstation cabs across India
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">{siteConfig.tagline}</h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">{siteConfig.description}</p>
          </div>
          <div id="book" className="mt-10 scroll-mt-24">
            <SearchCard key={`${from?.id}-${to?.id}`} defaults={{ from, to }} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6" aria-labelledby="routes-h">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 id="routes-h" className="text-2xl font-bold tracking-tight sm:text-3xl">Popular routes</h2>
            <p className="mt-1 text-muted-foreground">Most-booked outstation journeys. Prices are indicative one-way starting fares.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {routes.slice(0, 6).map((r) => <RouteCard key={r.id} route={r} />)}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Photos via Wikimedia Commons (CC BY-SA). <Link href="/credits" className="underline hover:text-foreground">Photo credits</Link>
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6" aria-labelledby="interest-h">
        <h2 id="interest-h" className="text-2xl font-bold tracking-tight sm:text-3xl">Find things to do by interest</h2>
        <p className="mb-6 mt-1 text-muted-foreground">Whatever you&apos;re into, we&apos;ve got it.</p>
        <InterestTiles />
      </section>

      <section className="bg-card py-16" aria-labelledby="why-h">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="why-h" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Why choose {siteConfig.shortName}</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {why.map(({ icon: I, title, text }) => (
              <div key={title} className="text-center">
                <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-accent text-primary"><I className="size-6" /></div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="cars-h">
        <h2 id="cars-h" className="text-2xl font-bold tracking-tight sm:text-3xl">Popular cars</h2>
        <p className="mt-1 text-muted-foreground">From hatchbacks to premium SUVs — the right ride for every trip.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map((c) => <CatalogCarCard key={c.id} car={c} />)}
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-brand-gradient py-20 text-primary-foreground" aria-labelledby="how-h">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 -z-10 size-96 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 -z-10 size-96 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <p className="mx-auto inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider ring-1 ring-white/25">Simple as 1-2-3-4</p>
            <h2 id="how-h" className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
            <p className="mx-auto mt-2 max-w-xl text-white/80">From search to seat in a few minutes, whether you go by road, rail or air.</p>
          </div>
          <ol className="relative mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            <span aria-hidden className="absolute left-[12.5%] right-[12.5%] top-8 hidden border-t-2 border-dashed border-white/35 lg:block" />
            {steps.map(({ icon: I, title, text }, i) => (
              <li key={title} className="group relative mt-8 flex flex-col items-center rounded-2xl bg-white/10 px-5 pb-7 text-center ring-1 ring-white/15 backdrop-blur transition duration-300 hover:-translate-y-1 hover:bg-white/15">
                <div className="relative -mt-8 grid size-16 place-items-center rounded-2xl bg-white text-primary shadow-lift transition duration-300 group-hover:scale-105">
                  <I className="size-7" />
                  <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-amber-300 text-xs font-bold text-slate-900 ring-2 ring-white">{i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 max-w-[16rem] text-sm leading-relaxed text-white/80">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 text-center">
            <Link href="#book" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-primary shadow-lift transition hover:bg-white/90">
              Start your search <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="t-h">
        <h2 id="t-h" className="text-2xl font-bold tracking-tight sm:text-3xl">Loved by travellers</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.name} className="rounded-2xl border bg-card p-6 shadow-soft">
              <Quote className="mb-3 size-6 text-primary/40" />
              <blockquote className="text-sm leading-relaxed">{t.text}</blockquote>
              <figcaption className="mt-4 flex items-center justify-between text-sm">
                <span className="font-semibold">{t.name} <span className="font-normal text-muted-foreground">· {t.city}</span></span>
                <span className="flex text-amber-500" aria-label="5 out of 5 stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-3.5 fill-current" />)}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Sample testimonials shown for demonstration.</p>
      </section>
    </>
  );
}
