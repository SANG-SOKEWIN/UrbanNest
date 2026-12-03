import type { Location } from "@/types/property";

export const popularLocations: { name: Location; note: string; image: string; imageAlt: string }[] = [
  {
    name: "Phnom Penh",
    note: "Capital living, from riverside flats to family villas",
    image: "/images/locations/phnom-penh.jpg",
    imageAlt: "Phnom Penh skyline behind the Royal Palace rooftops",
  },
  {
    name: "Siem Reap",
    note: "Garden homes close to the temples",
    image: "/images/locations/siem-reap.jpg",
    imageAlt: "Angkor Wat reflected in still water",
  },
  {
    name: "Kampot",
    note: "Slow riverside days and heritage streets",
    image: "/images/locations/kampot.jpg",
    imageAlt: "Fishing boats on the Kampot River",
  },
  {
    name: "Sihanoukville",
    note: "Coastal property on the Gulf of Thailand",
    image: "/images/locations/sihanoukville.jpg",
    imageAlt: "Shaded sandy beach near Sihanoukville",
  },
];
