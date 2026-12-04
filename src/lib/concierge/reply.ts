/** Every sentence about listings, built from database values. */
import type { Amenity, Criteria, Lang } from "@/lib/concierge/types";
import { formatPrice, formatUsd } from "@/lib/format";
import type { Location, PropertySummary, PropertyType } from "@/types/property";

const PLACE: Record<Location, string> = { "Phnom Penh": "ភ្នំពេញ", "Siem Reap": "សៀមរាប", Kampot: "កំពត", Sihanoukville: "ព្រះសីហនុ" };
const TYPE: Record<PropertyType, [string, string, string]> = {
  Villa: ["villa", "villas", "វីឡា"], Apartment: ["apartment", "apartments", "អាផាតមិន"], Townhouse: ["townhouse", "townhouses", "ផ្ទះល្វែង"], House: ["house", "houses", "ផ្ទះ"],
};
export const AMENITY_NAME: Record<Amenity, Record<Lang, string>> = {
  pool: { en: "swimming pool", km: "អាងហែលទឹក" }, parking: { en: "parking", km: "ចំណតរថយន្ត" }, security: { en: "security", km: "សន្តិសុខ" },
  garden: { en: "garden", km: "សួន" }, gym: { en: "gym", km: "កន្លែងហាត់ប្រាណ" }, furnished: { en: "furnished", km: "មានគ្រឿងសង្ហារិម" },
  balcony: { en: "balcony or verandah", km: "យ៉រ" }, pets: { en: "pet friendly", km: "អនុញ្ញាតសត្វចិញ្ចឹម" },
};

export const placeName = (location: Location, lang: Lang) => (lang === "km" ? PLACE[location] : location);

/** A one-line description of what is being searched for. */
export function summarise(c: Criteria, lang: Lang) {
  const parts = lang === "km"
    ? [
        c.type ? TYPE[c.type][2] : "អចលនទ្រព្យ",
        c.status === "sale" ? "សម្រាប់លក់" : c.status === "rent" ? "សម្រាប់ជួល" : "",
        c.location ? `នៅ${PLACE[c.location]}` : "", c.district ?? "",
        c.minPrice ? `ចាប់ពី ${formatUsd(c.minPrice)}` : "", c.maxPrice ? `មិនលើស ${formatUsd(c.maxPrice)}${c.status === "rent" ? " ក្នុងមួយខែ" : ""}` : "",
        c.beds ? `បន្ទប់គេងយ៉ាងតិច ${c.beds}` : "", c.baths ? `បន្ទប់ទឹកយ៉ាងតិច ${c.baths}` : "",
        ...c.amenities.map((a) => AMENITY_NAME[a].km),
      ]
    : [
        c.type ? TYPE[c.type][1] : "homes",
        c.status === "sale" ? "for sale" : c.status === "rent" ? "to rent" : "",
        c.district ? `in ${c.district}` : "", c.location ? `in ${c.location}` : "",
        c.minPrice ? `from ${formatUsd(c.minPrice)}` : "", c.maxPrice ? `up to ${formatUsd(c.maxPrice)}${c.status === "rent" ? " a month" : ""}` : "",
        c.beds ? `with at least ${c.beds} bedrooms` : "", c.baths ? `and ${c.baths} bathrooms` : "",
        c.amenities.length ? `with ${c.amenities.map((a) => AMENITY_NAME[a].en).join(", ")}` : "",
      ];
  return parts.filter(Boolean).join(" ");
}

export function reasons(p: PropertySummary, c: Criteria, lang: Lang, amenities: Amenity[]) {
  const km = lang === "km";
  return [
    c.district ? (km ? `នៅ ${p.district}` : `In ${p.district}`) : c.location ? (km ? `នៅ${PLACE[p.location]}` : `In ${p.location}`) : null,
    c.type ? (km ? `ប្រភេទ${TYPE[p.type][2]}` : `A ${TYPE[p.type][0]}`) : null,
    c.maxPrice || c.minPrice ? (km ? `${formatPrice(p.price, p.status)} ក្នុងថវិការបស់អ្នក` : `${formatPrice(p.price, p.status)} is within your budget`) : null,
    c.beds ? (km ? `បន្ទប់គេង ${p.bedrooms}` : `${p.bedrooms} bedrooms`) : null,
    c.baths ? (km ? `បន្ទប់ទឹក ${p.bathrooms}` : `${p.bathrooms} bathrooms`) : null,
    ...amenities.map((a) => (km ? `មាន${AMENITY_NAME[a].km}` : `Has ${AMENITY_NAME[a].en}`)),
    p.availability === "under-offer" ? (km ? "កំពុងមានការផ្តល់ជូន" : "Currently under offer") : null,
  ].filter((r): r is string => r !== null);
}

export const SAY = {
  found: (n: number, shown: number, what: string, lang: Lang) =>
    lang === "km"
      ? `រកឃើញ ${n} សម្រាប់៖ ${what}។${n > shown ? ` ខាងក្រោមជា ${shown} ដំបូង។` : ""}`
      : `I found ${n} ${n === 1 ? "match" : "matches"} for ${what}.${n > shown ? ` Here are the first ${shown}.` : ""}`,
  none: (what: string, lang: Lang) =>
    lang === "km" ? `មិនមានអចលនទ្រព្យត្រូវនឹង៖ ${what} ទេ។ សូមសាកល្បងបន្ធូរលក្ខខណ្ឌមួយ។` : `No listings match ${what}. Try loosening one of your requirements.`,
  assumed: (status: "sale" | "rent", lang: Lang) =>
    lang === "km" ? `ផ្អែកលើថវិកា ខ្ញុំសន្មតថាអ្នកចង់${status === "sale" ? "ទិញ" : "ជួល"}។` : `From the budget, I've assumed you want to ${status === "sale" ? "buy" : "rent"}.`,
  askStatus: { en: "Are you looking to buy or rent?", km: "តើអ្នកចង់ទិញ ឬជួល?" },
  askBudget: { en: "What is the most you would like to spend?", km: "តើថវិកាអតិបរមារបស់អ្នកប៉ុន្មាន?" },
  askWhere: { en: "Which city would you like, and what is your budget? You can also just say \"anywhere\".", km: "តើអ្នកចង់នៅទីក្រុងណា ហើយថវិកាប៉ុន្មាន? អ្នកក៏អាចនិយាយថា \"ទីតាំងណាក៏បាន\"។" },
  offtopic: { en: "I can help you find and compare homes in our listings, and answer questions about UrbanNest.", km: "ខ្ញុំអាចជួយស្វែងរក និងប្រៀបធៀបផ្ទះក្នុងបញ្ជីរបស់យើង និងឆ្លើយសំណួរអំពី UrbanNest។" },
  compare: { en: "Here is how those locations compare in our current listings.", km: "នេះជាការប្រៀបធៀបទីតាំងទាំងនោះ ផ្អែកលើបញ្ជីបច្ចុប្បន្នរបស់យើង។" },
  moveIn: (date: string, lang: Lang) => (lang === "km" ? `ខ្ញុំបានកត់ថាអ្នកចង់ផ្លាស់ចូលនៅ ${date} សូមបញ្ជាក់វាជាមួយភ្នាក់ងារ។` : `Noted: you'd like to move in around ${date}. Please confirm availability with an agent.`),
};

export const NEXT_STEPS: Record<Lang, { label: string; send: string }[]> = {
  en: [{ label: "Any location", send: "Any location" }, { label: "No budget limit", send: "No budget limit" }, { label: "Any type", send: "Any type" }],
  km: [{ label: "ទីតាំងណាក៏បាន", send: "ទីតាំងណាក៏បាន" }, { label: "មិនកំណត់ថវិកា", send: "មិនកំណត់ថវិកា" }, { label: "ប្រភេទណាក៏បាន", send: "ប្រភេទណាក៏បាន" }],
};
