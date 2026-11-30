// "Find things to do by interest": each interest groups destinations (all bookable cities from the location list).
// Photo files live in /public/explore (or /public/routes for cities that already have a route photo); credits are in photo-credits.ts.
export type InterestDestination = {
  id: string; // location id (see services/location/cities.ts), used to pre-fill the search
  name: string;
  state: string;
  blurb: string;
  img: string;
};

export type Interest = {
  slug: "outdoors" | "food" | "culture" | "water";
  label: string;
  tagline: string;
  cover: string;
  destinations: InterestDestination[];
};

export const interests: Interest[] = [
  {
    slug: "outdoors",
    label: "Outdoors",
    tagline: "Mountains, tea estates, rivers and trails for a weekend away from the city.",
    cover: "/explore/munnar.jpg",
    destinations: [
      { id: "manali", name: "Manali", state: "Himachal Pradesh", blurb: "Snow peaks, Solang Valley and the road to Rohtang: the Himalayas' classic adventure base.", img: "/explore/manali.jpg" },
      { id: "shimla", name: "Shimla", state: "Himachal Pradesh", blurb: "A colonial-era hill station with a pine-fringed Ridge and toy-train views.", img: "/explore/shimla.jpg" },
      { id: "munnar", name: "Munnar", state: "Kerala", blurb: "Rolling tea estates and misty viewpoints high in the Western Ghats.", img: "/explore/munnar.jpg" },
      { id: "coorg", name: "Coorg", state: "Karnataka", blurb: "Coffee estates, waterfalls and easy trekking trails.", img: "/explore/coorg.jpg" },
      { id: "rishikesh", name: "Rishikesh", state: "Uttarakhand", blurb: "River rafting, suspension bridges and yoga on the banks of the Ganges.", img: "/explore/rishikesh.jpg" },
    ],
  },
  {
    slug: "food",
    label: "Food",
    tagline: "Road-trip-worthy plates: biryani, kebabs, kulchas and sweets in their home towns.",
    cover: "/explore/hyderabad.jpg",
    destinations: [
      { id: "amritsar", name: "Amritsar", state: "Punjab", blurb: "Buttery kulchas with chhole, creamy lassi and langar meals near the Golden Temple.", img: "/explore/amritsar.jpg" },
      { id: "hyderabad", name: "Hyderabad", state: "Telangana", blurb: "Home of dum biryani, haleem and Irani chai.", img: "/explore/hyderabad.jpg" },
      { id: "lucknow", name: "Lucknow", state: "Uttar Pradesh", blurb: "Melt-in-the-mouth galouti kebabs and slow-cooked Awadhi dishes.", img: "/explore/lucknow.jpg" },
      { id: "kolkata", name: "Kolkata", state: "West Bengal", blurb: "Rosogolla, mishti doi and street-side rolls.", img: "/explore/kolkata.jpg" },
    ],
  },
  {
    slug: "culture",
    label: "Culture",
    tagline: "Palaces, forts, ghats and the monuments that built India's story.",
    cover: "/routes/jaipur.jpg",
    destinations: [
      { id: "jaipur", name: "Jaipur", state: "Rajasthan", blurb: "The Pink City: Hawa Mahal, Amber Fort and bustling bazaars.", img: "/routes/jaipur.jpg" },
      { id: "agra", name: "Agra", state: "Uttar Pradesh", blurb: "The Taj Mahal at sunrise, plus Agra Fort and Fatehpur Sikri.", img: "/routes/agra.jpg" },
      { id: "udaipur", name: "Udaipur", state: "Rajasthan", blurb: "Lakeside palaces and old-city lanes in the City of Lakes.", img: "/explore/udaipur.jpg" },
      { id: "varanasi", name: "Varanasi", state: "Uttar Pradesh", blurb: "Ancient ghats, boat rides at dawn and the evening Ganga aarti.", img: "/explore/varanasi.jpg" },
      { id: "jodhpur", name: "Jodhpur", state: "Rajasthan", blurb: "The towering Mehrangarh Fort above the blue-washed old city.", img: "/explore/jodhpur.jpg" },
      { id: "mysore", name: "Mysore", state: "Karnataka", blurb: "A grand palace, silk sarees and sandalwood.", img: "/routes/mysore.jpg" },
    ],
  },
  {
    slug: "water",
    label: "Water",
    tagline: "Beaches, backwaters and seaside promenades.",
    cover: "/explore/goa.jpg",
    destinations: [
      { id: "goa", name: "Goa", state: "Goa", blurb: "Palm-lined beaches, rocky headlands and sunset shacks.", img: "/explore/goa.jpg" },
      { id: "kochi", name: "Kochi", state: "Kerala", blurb: "Gateway to the Kerala backwaters and their slow houseboat cruises.", img: "/explore/kochi.jpg" },
      { id: "pondicherry", name: "Pondicherry", state: "Puducherry", blurb: "French Quarter streets and a breezy seaside promenade.", img: "/explore/pondicherry.jpg" },
      { id: "visakhapatnam", name: "Visakhapatnam", state: "Andhra Pradesh", blurb: "Long city beaches with hills rising right behind the sea.", img: "/explore/visakhapatnam.jpg" },
    ],
  },
];

export const interestBySlug = new Map(interests.map((i) => [i.slug, i]));
