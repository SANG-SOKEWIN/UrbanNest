/**
 * Turns understood criteria into answers using only what the repository returns. The
 * catalogue is injected, so tests can use the real database or none.
 */
import { KNOWLEDGE } from "@/lib/concierge/knowledge";
import { NEXT_STEPS, placeName, reasons, SAY, summarise } from "@/lib/concierge/reply";
import type { Amenity, Block, ComparisonRow, Criteria, Lang } from "@/lib/concierge/types";
import { mergeCriteria, type Understanding } from "@/lib/concierge/understanding";
import { formatPrice } from "@/lib/format";
import { defaultQuery, propertiesHref, type SearchQuery } from "@/lib/search";
import type { PropertySummary } from "@/types/property";

export interface Catalogue {
  search: (query: SearchQuery) => Promise<{ items: PropertySummary[]; total: number }>;
  /** Amenity and feature text for published listings. */
  details: (ids: string[]) => Promise<Map<string, string[]>>;
}

const AMENITY_TEXT: Record<Amenity, RegExp> = {
  pool: /pool/i, parking: /parking|garage/i, security: /security|gated|secure/i, garden: /garden/i, gym: /gym/i,
  furnished: /^furnished/i, balcony: /balcon|verandah|terrace/i, pets: /pet/i,
};
const SHOWN = 3;

const toQuery = (c: Criteria): SearchQuery => ({
  ...defaultQuery, q: c.district ?? "", status: c.status ?? "all", location: c.location ?? "", type: c.type ?? "",
  minPrice: c.status ? c.minPrice : null, maxPrice: c.status ? c.maxPrice : null, beds: c.beds, baths: c.baths,
  page: 10, // the whole catalogue, for filtering by amenity here
});

export async function findMatches(c: Criteria, lang: Lang, catalogue: Catalogue) {
  const { items } = await catalogue.search(toQuery(c));
  // Homes that are no longer available are never recommended.
  let matches = items.filter((p) => p.availability !== "unavailable");
  const details = c.amenities.length ? await catalogue.details(matches.map((p) => p.id)) : new Map<string, string[]>();
  matches = matches.filter((p) => c.amenities.every((a) => details.get(p.id)?.some((text) => AMENITY_TEXT[a].test(text))));

  return {
    total: matches.length,
    items: matches.slice(0, SHOWN).map((property) => ({ property, reasons: reasons(property, c, lang, c.amenities) })),
    href: propertiesHref({ ...toQuery(c), page: 1 }),
  };
}

async function comparison(locations: Understanding["compare"], c: Criteria, lang: Lang, catalogue: Catalogue): Promise<ComparisonRow[]> {
  return Promise.all(
    [...new Set(locations)].slice(0, 4).map(async (location) => {
      const query = { ...toQuery(c), q: "", location };
      const homes = (await catalogue.search(query)).items.filter((p) => p.availability !== "unavailable");
      const range = (status: "sale" | "rent") => {
        const prices = homes.filter((p) => p.status === status).map((p) => p.price).sort((a, b) => a - b);
        if (prices.length === 0) return null;
        const low = formatPrice(prices[0], status);
        return prices.length === 1 ? low : `${low.replace(" / month", "")} – ${formatPrice(prices.at(-1)!, status)}`;
      };
      return {
        location, total: homes.length, forSale: homes.filter((p) => p.status === "sale").length, forRent: homes.filter((p) => p.status === "rent").length,
        saleRange: range("sale"), rentRange: range("rent"), href: propertiesHref({ ...query, page: 1 }),
      };
    }),
  );
}

export async function answer(previous: Criteria, u: Understanding, lang: Lang, catalogue: Catalogue): Promise<{ blocks: Block[]; criteria: Criteria }> {
  const text = (value: string): Block => ({ kind: "text", text: value });

  if (u.intent === "faq" && u.faq) {
    const blocks: Block[] = [text(KNOWLEDGE[u.faq][lang])];
    if (["viewing", "buying", "renting", "services", "demo"].includes(u.faq)) blocks.push({ kind: "enquire" });
    return { blocks, criteria: previous };
  }
  if (u.intent === "offtopic") return { blocks: [text(SAY.offtopic[lang])], criteria: previous };

  const criteria = mergeCriteria(previous, u.criteria, u.clear);
  if (u.intent === "compare" && u.compare.length >= 2) {
    const shared = { ...criteria, location: null, district: null };
    return { blocks: [text(SAY.compare[lang]), { kind: "compare", rows: await comparison(u.compare, shared, lang, catalogue) }], criteria: shared };
  }

  // Ask only when there is too little to search on.
  const specific = criteria.location || criteria.district || criteria.type || criteria.beds || criteria.maxPrice || criteria.minPrice || criteria.amenities.length || u.clear.length;
  if (!criteria.status && !specific) {
    const buy = lang === "km" ? ["ទិញ", "ជួល"] : ["Buy", "Rent"];
    return {
      blocks: [text(SAY.askStatus[lang]), { kind: "options", options: [{ label: buy[0], send: lang === "km" ? "ខ្ញុំចង់ទិញ" : "I want to buy" }, { label: buy[1], send: lang === "km" ? "ខ្ញុំចង់ជួល" : "I want to rent" }] }],
      criteria,
    };
  }
  if (criteria.status && !specific) return { blocks: [text(SAY.askWhere[lang])], criteria };

  const found = await findMatches(criteria, lang, catalogue);
  const blocks: Block[] = [];
  if (!previous.status && !u.criteria.status && criteria.status) blocks.push(text(SAY.assumed(criteria.status, lang)));
  if (found.total === 0) {
    blocks.push(text(SAY.none(summarise(criteria, lang), lang)), { kind: "options", options: NEXT_STEPS[lang] }, { kind: "enquire" });
  } else {
    blocks.push(text(SAY.found(found.total, found.items.length, summarise(criteria, lang), lang)), { kind: "properties", ...found });
  }
  if (u.criteria.moveIn) blocks.push(text(SAY.moveIn(u.criteria.moveIn, lang)));
  return { blocks, criteria };
}

export { placeName };
