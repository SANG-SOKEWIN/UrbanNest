/** Keyword understanding for English and Khmer. Deterministic, free and private. */
import { DISTRICTS, type FaqId, type Understanding } from "@/lib/concierge/understanding";
import type { Amenity, Criteria, Lang } from "@/lib/concierge/types";
import type { Location, PropertyType } from "@/types/property";

const KHMER_DIGITS = "០១២៣៤៥៦៧៨៩";
export const westernDigits = (text: string) => text.replace(/[០-៩]/g, (d) => String(KHMER_DIGITS.indexOf(d)));
export const detectLang = (text: string): Lang => ((text.match(/[ក-៿]/g)?.length ?? 0) >= 3 ? "km" : "en");

/** Short names, other spellings and Khmer names people use for Phnom Penh districts. */
const DISTRICT_ALIASES: [string, RegExp][] = [
  ["Tuol Kork", /\btk\b|\bt(ou|uo)l ?k(or|ou)k\b|ទួលគោក/i],
  ["Boeung Keng Kang", /\bbkk ?[123]?\b|បឹងកេងកង/i],
  ["Toul Tompoung", /\bttp\b|russian market|ទួលទំពូង/i],
  ["Tonle Bassac", /\bbassac\b|ទន្លេបាសាក់/i],
  ["Daun Penh", /\bdoun ?penh\b|ដូនពេញ/i],
  ["Chroy Changvar", /ជ្រោយចង្វារ/],
  ["Sen Sok", /\bsensok\b|សែនសុខ/i],
  ["Koh Pich", /diamond island|កោះពេជ្រ/i],
];

const PLACES: [Location, RegExp][] = [
  ["Phnom Penh", /phnom ?penh|\bpp\b|ភ្នំពេញ/i],
  ["Siem Reap", /siem ?reap|angkor|សៀមរាប/i],
  ["Kampot", /kampot|កំពត/i],
  ["Sihanoukville", /sihanouk ?ville|kompong som|ព្រះសីហនុ|កំពង់សោម/i],
];
// Order matters: "townhouse" and Khmer link houses before the general word for house.
const TYPES: [PropertyType, RegExp][] = [
  ["Villa", /\bvillas?\b|វីឡា/i],
  ["Apartment", /\bapartments?\b|\bflats?\b|\bcondos?\b|\bstudio\b|អាផាតមិន|អាផាតម៉ិន|ខុនដូ/i],
  ["Townhouse", /\btown ?houses?\b|\bshophouse\b|ផ្ទះល្វែង/i],
  ["House", /\bhouses?\b|ផ្ទះវីឡាតូច|ផ្ទះ(?!ល្វែង)/i],
];
const AMENITY_WORDS: [Amenity, RegExp][] = [
  ["pool", /\bpool\b|swimming|អាងហែលទឹក/i], ["parking", /\bparking\b|\bgarage\b|ចតរថយន្ត|ចំណត|កន្លែងចត/i],
  ["security", /\bsecurity\b|\bgated\b|សន្តិសុខ/i], ["garden", /\bgarden\b|\byard\b|សួន/i], ["gym", /\bgym\b|fitness|កន្លែងហាត់ប្រាណ/i],
  ["furnished", /(?<!un)\bfurnished\b|មានគ្រឿងសង្ហារិម/i], ["balcony", /\bbalcon(y|ies)\b|យ៉រ|វេរ៉ង់ដា/i], ["pets", /\bpets?\b|\bdog\b|\bcat\b|សត្វចិញ្ចឹម/i],
];
const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

const AMOUNT = String.raw`(\$)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k\b|thousand|ពាន់|m\b|million|លាន)?\s*(\$|usd|dollars?|ដុល្លារ)?`;

function amount(digits: string, unit: string | undefined) {
  const base = Number(digits.replaceAll(",", ""));
  const scale = !unit ? 1 : /^(k|thousand|ពាន់)$/i.test(unit) ? 1_000 : 1_000_000;
  return Math.round(base * scale);
}

function budget(text: string): Pick<Partial<Criteria>, "minPrice" | "maxPrice"> {
  // Counts of rooms, areas and dates are not money.
  const clean = text.replace(/\d+\s*-?\s*(bed(room)?s?|bath(room)?s?|br\b|sqm|m2|m²)|បន្ទប់(គេង|ទឹក)\s*\d+|\d+\s*បន្ទប់|\b20\d\d-\d\d(-\d\d)?\b/gi, " ");
  const range = clean.match(new RegExp(String.raw`(?:between|from|ចន្លោះ|ពី)\s*${AMOUNT}\s*(?:and|to|-|–|និង|ដល់)\s*${AMOUNT}`, "i"));
  if (range) {
    const high = amount(range[6], range[7]);
    return { minPrice: amount(range[2], range[3] ?? (Number(range[2]) < 1000 ? range[7] : undefined)), maxPrice: high };
  }
  const found = [...clean.matchAll(new RegExp(AMOUNT, "gi"))]
    .map((m) => ({ value: amount(m[2], m[3]), money: Boolean(m[1] || m[3] || m[4]), index: m.index }))
    // A bare number counts only if it is large enough to be a price.
    .filter((x) => x.value >= (x.money ? 50 : 300));
  if (found.length === 0) return {};
  const first = found[0];
  const before = clean.slice(Math.max(0, first.index - 24), first.index).toLowerCase();
  const after = clean.slice(first.index, first.index + 40).toLowerCase();
  if (/(over|above|at least|more than|minimum|from|លើស|ចាប់ពី)\s*$/.test(before) && !/មិនលើស\s*$/.test(before)) return { minPrice: first.value };
  if (/or more|and above|ឡើងទៅ/.test(after)) return { minPrice: first.value };
  return { maxPrice: first.value };
}

function rooms(text: string, english: string, khmer: string) {
  const count = text.match(new RegExp(String.raw`(\d+|one|two|three|four|five|six)\s*[- ]?\s*(?:${english})`, "i"))?.[1]
    ?? text.match(new RegExp(String.raw`(?:${khmer})\s*(\d+)`))?.[1]
    ?? text.match(new RegExp(String.raw`(\d+)\s*(?:${khmer})`))?.[1];
  return count ? (NUMBER_WORDS[count.toLowerCase()] ?? Number(count)) : undefined;
}

const FAQ: [FaqId, RegExp][] = [
  ["privacy", /privacy|my data|personal (data|information)|ឯកជនភាព|ទិន្នន័យ/i],
  ["advice", /mortgage|loan|interest rate|legal|lawyer|invest|return|\btax\b|visa|កម្ចី|ការប្រាក់|ច្បាប់|វិនិយោគ|ពន្ធ/i],
  ["demo", /is this (real|a demo)|real (company|listing|agency)|demonstration|fake|ពិតឬ|សាកល្បង/i],
  ["viewing", /\bhow .*\b(view|visit)|viewing (process|work|procedure)|មើលផ្ទះ.*(យ៉ាងម៉េច|របៀប)|របៀប.*មើលផ្ទះ/i],
  ["buying", /\bhow .*(buy|purchase)\b|buying process|can foreigners|របៀប.*ទិញ/i],
  ["renting", /\bhow .*\brent\b|rental process|deposit|\blease\b|របៀប.*ជួល|ប្រាក់កក់/i],
  ["services", /what (services|do you do)|your services|សេវាកម្ម/i],
  ["locations", /which (locations|cities|areas)|where do you|ទីតាំងណា|តំបន់ណា/i],
  ["types", /what (types|kinds)|ប្រភេទ.*អ្វី/i],
  ["greeting", /^\s*(hi|hello|hey|good (morning|evening|afternoon)|thanks?|thank you|សួស្ដី|សួស្តី|ជំរាបសួរ|អរគុណ)[\s!.។]*$/i],
];

export function parseMessage(message: string): Understanding {
  const text = westernDigits(message).slice(0, 500);
  const places = PLACES.filter(([, p]) => p.test(text)).map(([name]) => name);
  const compare = /\bcompare\b|\bvs\.?\b|versus|difference between|ប្រៀបធៀប/i.test(text);
  const rent = /\brent(al|ing)?\b|\blease\b|per month|monthly|\/ ?month|ជួល|ក្នុងមួយខែ/i.test(text);
  const sale = /\bbuy(ing)?\b|\bpurchase\b|for sale|\bown\b|ទិញ|សម្រាប់លក់/i.test(text);
  const clear: (keyof Criteria)[] = [];
  if (/any (location|city|area|where)|anywhere|ទីតាំងណាក៏បាន|កន្លែងណាក៏បាន/i.test(text)) clear.push("location", "district");
  if (/any (type|kind)|ប្រភេទណាក៏បាន/i.test(text)) clear.push("type");
  if (/\b(no|any|remove( the)?) (budget|price)( limit)?\b|មិនកំណត់(ថវិកា|តម្លៃ)/i.test(text)) clear.push("minPrice", "maxPrice");
  if (/any (number of )?(bed|room)|ចំនួនបន្ទប់ណាក៏បាន/i.test(text)) clear.push("beds", "baths");

  const type = TYPES.find(([, p]) => p.test(text))?.[0];
  const criteria: Partial<Criteria> = {
    ...(rent !== sale ? { status: rent ? "rent" : "sale" } : {}),
    ...(places.length === 1 ? { location: places[0] } : {}),
    ...(type && !clear.includes("type") ? { type } : {}),
    ...(clear.includes("minPrice") ? {} : budget(text)),
    amenities: AMENITY_WORDS.filter(([, p]) => p.test(text)).map(([a]) => a),
  };
  const district = DISTRICTS.find((d) => text.toLowerCase().includes(d.toLowerCase())) ?? DISTRICT_ALIASES.find(([, p]) => p.test(text))?.[0];
  if (district) criteria.district = district;
  const beds = rooms(text, "bed(?:room)?s?|br\\b", "បន្ទប់គេង");
  const baths = rooms(text, "bath(?:room)?s?", "បន្ទប់ទឹក");
  if (beds) criteria.beds = beds;
  if (baths) criteria.baths = baths;
  const moveIn = text.match(/\b20\d\d-\d\d(?:-\d\d)?\b/)?.[0];
  if (moveIn) criteria.moveIn = moveIn;

  const stated = Object.entries(criteria).some(([, v]) => (Array.isArray(v) ? v.length > 0 : v !== undefined));
  const faq = FAQ.find(([, p]) => p.test(text))?.[0] ?? null;
  const looking = /\b(find|show|search|looking|need|want|suitable|recommend|property|properties|home|homes)\b|រក|ស្វែងរក|បង្ហាញ|ចង់បាន|អចលនទ្រព្យ/i.test(text);

  const intent = compare && places.length >= 2 ? "compare"
    : faq && (faq === "advice" || faq === "privacy" || faq === "demo" || /\b(how|what|which|can)\b|\?|របៀប|អ្វី|ណា/i.test(text) || faq === "greeting") ? "faq"
    : stated || clear.length > 0 || looking ? "search"
    : "offtopic";

  return { lang: detectLang(message), intent, criteria, clear, compare: compare ? places : [], faq: intent === "faq" ? faq : null };
}
