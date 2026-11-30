// Real photos for cars, trains and flights (self-hosted; credits in photo-credits.ts).
// Cars: matched by model name, so the seeded placeholder SVGs are replaced without touching the database.
// A custom (non-.svg) car imageUrl set in the admin panel always wins.

const carFiles: [RegExp, string][] = [
  [/swift/i, "/cars/swift.jpg"],
  [/dzire/i, "/cars/dzire.jpg"],
  [/aura/i, "/cars/aura.jpg"],
  [/amaze/i, "/cars/amaze.jpg"],
  [/ertiga/i, "/cars/ertiga.jpg"],
  [/carens/i, "/cars/carens.jpg"],
  [/innova/i, "/cars/innova.jpg"],
  [/fortuner/i, "/cars/fortuner.jpg"],
];

export function carPhotoFor(car: { brand: string; model: string; imageUrl: string }): string {
  if (!car.imageUrl.endsWith(".svg")) return car.imageUrl;
  const hit = carFiles.find(([re]) => re.test(`${car.brand} ${car.model}`));
  return hit ? hit[1] : car.imageUrl;
}

const trainFiles: [RegExp, string][] = [
  [/vande bharat/i, "/transit/train-vande-bharat.jpg"],
  [/rajdhani/i, "/transit/train-rajdhani.jpg"],
  [/shatabdi/i, "/transit/train-shatabdi.jpg"],
  [/duronto/i, "/transit/train-duronto.jpg"],
  [/superfast/i, "/transit/train-superfast.jpg"],
];

const flightFiles: [RegExp, string][] = [
  [/air india express/i, "/transit/flight-airindiaexpress.jpg"],
  [/air india/i, "/transit/flight-airindia.jpg"],
  [/indigo/i, "/transit/flight-indigo.jpg"],
  [/akasa/i, "/transit/flight-akasa.jpg"],
  [/spicejet/i, "/transit/flight-spicejet.jpg"],
];

/** Photo for a train by service name ("Vande Bharat Express") or a flight by airline ("IndiGo"). */
export function transitPhotoFor(mode: "TRAIN" | "FLIGHT", name: string): string {
  const hit = (mode === "TRAIN" ? trainFiles : flightFiles).find(([re]) => re.test(name));
  return hit ? hit[1] : mode === "TRAIN" ? "/transit/train-mail.jpg" : "/transit/flight-indigo.jpg";
}
