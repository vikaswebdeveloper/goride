import type { Metadata } from "next";
import { ContentPage } from "@/components/layout/content-page";
import { routePhotos } from "@/config/route-photos";
import { photoCredits, type PhotoCredit } from "@/config/photo-credits";

export const metadata: Metadata = { title: "Photo credits" };

type Row = { label: string; credit: PhotoCredit };

const section = (prefix: string) => Object.entries(photoCredits).filter(([k]) => k.startsWith(prefix)).map(([, v]): Row => ({ label: v.label, credit: v }));

const groups: { title: string; rows: Row[] }[] = [
  { title: "Popular routes", rows: Object.values(routePhotos).map((p): Row => ({ label: p.landmark, credit: { ...p.credit, label: p.landmark, title: "" } })) },
  { title: "Things to do", rows: section("/explore/") },
  { title: "Cars", rows: section("/cars/") },
  { title: "Trains and flights", rows: section("/transit/") },
];

export default function CreditsPage() {
  return (
    <ContentPage title="Photo credits" intro="Photographs on this site come from Wikimedia Commons and are used under Creative Commons licences. Thank you to the photographers.">
      {groups.map((g) => (
        <div key={g.title}>
          <h2>{g.title}</h2>
          <ul>
            {g.rows.map((r) => (
              <li key={r.label}>
                {r.label}:{" "}
                <a href={r.credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">photo by {r.credit.author}</a>
                {" / "}
                <a href={r.credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">{r.credit.license}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-sm text-muted-foreground">Photos may have been resized or cropped for display. Cars and aircraft shown are representative of the vehicle type and may differ from your actual vehicle.</p>
    </ContentPage>
  );
}
