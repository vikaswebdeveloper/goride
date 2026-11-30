import Image from "next/image";
import { transitPhotoFor } from "@/config/vehicle-photos";
import { cn } from "@/lib/utils";

/** Photo of the train type / airline. `name` is the train name ("Rajdhani Express") or airline ("IndiGo"). */
export function TransitPhoto({ mode, name, className, priority }: { mode: "TRAIN" | "FLIGHT"; name: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative aspect-[16/10] overflow-hidden rounded-xl bg-secondary", className)}>
      <Image src={transitPhotoFor(mode, name)} alt={`${name} ${mode === "TRAIN" ? "train" : "aircraft"}`} fill sizes="200px" priority={priority} className="object-cover" />
    </div>
  );
}
