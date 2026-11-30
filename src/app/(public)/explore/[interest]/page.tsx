import { ArrowRight, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InterestTiles } from "@/components/explore/interest-tiles";
import { buttonVariants } from "@/components/ui/button";
import { interestBySlug, interests } from "@/config/interests";

export const dynamicParams = false;

export function generateStaticParams() {
  return interests.map((i) => ({ interest: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ interest: string }> }): Promise<Metadata> {
  const i = interestBySlug.get((await params).interest as never);
  return { title: i ? `${i.label} trips` : "Explore" };
}

export default async function InterestPage({ params }: { params: Promise<{ interest: string }> }) {
  const interest = interestBySlug.get((await params).interest as never);
  if (!interest) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Find things to do by interest</h1>
      <p className="mt-2 text-muted-foreground">Whatever you&apos;re into, pick a place and we&apos;ll get you there by cab, train or flight.</p>
      <InterestTiles active={interest.slug} className="mt-6" />

      <section className="mt-12" aria-labelledby="dest-h">
        <h2 id="dest-h" className="text-2xl font-bold tracking-tight">{interest.label} destinations</h2>
        <p className="mt-1 max-w-2xl text-muted-foreground">{interest.tagline}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {interest.destinations.map((d, idx) => (
            <article key={d.id} className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
                <Image src={d.img} alt={`${d.name}, ${d.state}`} fill priority={idx === 0} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <p className="absolute bottom-3 left-4 flex items-center gap-1.5 text-sm font-medium text-white drop-shadow"><MapPin className="size-3.5" /> {d.state}</p>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <h3 className="text-lg font-semibold">{d.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d.blurb}</p>
                </div>
                <Link href={`/?toId=${d.id}#book`} className={buttonVariants({ variant: "outline" }) + " w-fit gap-2 rounded-xl"}>
                  Plan a trip to {d.name} <ArrowRight className="size-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <p className="mt-10 text-xs text-muted-foreground">
        Photos via Wikimedia Commons under Creative Commons licences. <Link href="/credits" className="underline hover:text-foreground">Photo credits</Link>
      </p>
    </div>
  );
}
