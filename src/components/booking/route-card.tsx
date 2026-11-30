import { ArrowRight, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { routePhotoFor } from "@/config/route-photos";
import { formatDuration } from "@/utils/dates";
import { formatINR } from "@/utils/money";

type Props = { route: { fromCity: string; toCity: string; distanceKm: number; durationMins: number; startingPrice: number | null; fromId: string | null; toId: string | null; imageUrl?: string | null } };

export function RouteCard({ route }: Props) {
  const href = route.fromId && route.toId ? `/?fromId=${route.fromId}&toId=${route.toId}#book` : "/#book";
  const photo = routePhotoFor(route);
  return (
    <Link href={href} className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift">
      {photo ? (
        <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
          <Image
            src={photo.src} alt={photo.landmark ? `${photo.landmark}, ${route.toCity}` : `${route.toCity}`} fill
            sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
          <p className="absolute bottom-3 left-4 flex items-center gap-1.5 text-sm font-medium text-white drop-shadow">
            <MapPin className="size-3.5" /> {photo.landmark ? `${photo.landmark}, ${route.toCity}` : route.toCity}
          </p>
        </div>
      ) : (
        <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/5 transition group-hover:scale-150" />
      )}
      <div className="relative flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-lg font-semibold">
            {route.fromCity} <ArrowRight className="size-4 text-primary transition group-hover:translate-x-1" /> {route.toCity}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{route.distanceKm} km · ~{formatDuration(route.durationMins)}</p>
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Indicative price from</p>
            <p className="text-xl font-bold text-primary">{route.startingPrice ? formatINR(route.startingPrice) : "—"}</p>
          </div>
          <span className="text-sm font-medium text-primary opacity-0 transition group-hover:opacity-100">Book now →</span>
        </div>
      </div>
    </Link>
  );
}
