import Image from "next/image";
import Link from "next/link";
import { interests } from "@/config/interests";
import { cn } from "@/lib/utils";

/** Square photo tiles, one per interest (home page + /explore). `active` highlights the current interest. */
export function InterestTiles({ active, className }: { active?: string; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4", className)}>
      {interests.map((i) => (
        <li key={i.slug}>
          <Link
            href={`/explore/${i.slug}`}
            aria-current={active === i.slug ? "page" : undefined}
            className={cn(
              "group relative block aspect-square overflow-hidden rounded-xl bg-secondary shadow-soft outline-offset-2 transition duration-300 hover:-translate-y-1 hover:shadow-lift",
              active === i.slug && "ring-4 ring-primary",
            )}
          >
            <Image
              src={i.cover} alt="" fill sizes="(min-width:1024px) 25vw, 50vw"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute bottom-3 left-4 text-2xl font-extrabold tracking-tight text-white drop-shadow sm:text-3xl">{i.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
