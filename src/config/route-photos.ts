// Destination photos for popular routes, keyed by destination city (self-hosted in /public/routes).
// All photos are from Wikimedia Commons under CC BY-SA; the credit must stay visible (shown on /routes).
// A route's own `imageUrl` (set in the admin panel) takes precedence over these.
export type RoutePhoto = {
  src: string;
  landmark: string;
  credit: { author: string; license: string; licenseUrl: string; sourceUrl: string };
};

export const routePhotos: Record<string, RoutePhoto> = {
  "Jaipur": {
    src: "/routes/jaipur.jpg",
    landmark: "Hawa Mahal",
    credit: { author: "Chainwit.", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg" },
  },
  "Agra": {
    src: "/routes/agra.jpg",
    landmark: "Taj Mahal",
    credit: { author: "Yann; edited by King of Hearts", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:Taj_Mahal,_Agra,_India_edit2.jpg" },
  },
  "Chandigarh": {
    src: "/routes/chandigarh.jpg",
    landmark: "Rock Garden",
    credit: { author: "Antanana", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:Rock_Garden,_Chandigarh_114.jpg" },
  },
  "Dehradun": {
    src: "/routes/dehradun.jpg",
    landmark: "Forest Research Institute",
    credit: { author: "Mrigank Das", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:FRI,_Dehradun.jpg" },
  },
  "Pune": {
    src: "/routes/pune.jpg",
    landmark: "Shaniwar Wada",
    credit: { author: "Jonathansammy", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:Shanwar_Wada_Delhi_darwaza.jpg" },
  },
  "Mysore": {
    src: "/routes/mysore.jpg",
    landmark: "Mysore Palace",
    credit: { author: "Whistleraja", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:Mysore_Palace_-_Amba_Vilas_Palace.jpg" },
  },
  "Vijayawada": {
    src: "/routes/vijayawada.jpg",
    landmark: "Prakasam Barrage",
    credit: { author: "iMahesh", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:Indrakeeladri_and_Prakasam_Barrage_from_Tadepalli_(01).jpg" },
  },
};

export function routePhotoFor(route: { toCity: string; imageUrl?: string | null }): { src: string; landmark: string | null; credit: RoutePhoto["credit"] | null } | null {
  const known = routePhotos[route.toCity];
  if (route.imageUrl) return { src: route.imageUrl, landmark: known?.src === route.imageUrl ? known.landmark : null, credit: known?.src === route.imageUrl ? known.credit : null };
  return known ? { src: known.src, landmark: known.landmark, credit: known.credit } : null;
}
