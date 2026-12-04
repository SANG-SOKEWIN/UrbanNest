/**
 * The only facts the concierge states about UrbanNest, taken from the website's own content.
 * No mortgage rates, legal advice or investment claims.
 */
import type { FaqId } from "@/lib/concierge/understanding";
import type { Lang } from "@/lib/concierge/types";

export const KNOWLEDGE: Record<FaqId, Record<Lang, string>> = {
  greeting: {
    en: "Hello. Are you looking to buy or rent, and where would you like to live?",
    km: "សួស្ដី។ តើអ្នកចង់ទិញ ឬជួល ហើយចង់រស់នៅទីណា?",
  },
  locations: {
    en: "Our listings are in Phnom Penh, Siem Reap, Kampot and Sihanoukville.",
    km: "បញ្ជីអចលនទ្រព្យរបស់យើងស្ថិតនៅភ្នំពេញ សៀមរាប កំពត និងព្រះសីហនុ។",
  },
  types: {
    en: "We list villas, apartments, townhouses and houses, both for sale and for monthly rent.",
    km: "យើងមានវីឡា អាផាតមិន ផ្ទះល្វែង និងផ្ទះ ទាំងសម្រាប់លក់ និងជួលប្រចាំខែ។",
  },
  services: {
    en: "We help with buying, leasing and selling, and we coordinate independent lawyers for due diligence.",
    km: "យើងជួយក្នុងការទិញ ការជួល និងការលក់ ហើយសម្របសម្រួលមេធាវីឯករាជ្យសម្រាប់ការត្រួតពិនិត្យឯកសារ។",
  },
  viewing: {
    en: "Choose a home, then use Request viewing with a preferred date and time (Cambodia time). It stays pending until an agent confirms it.",
    km: "ជ្រើសរើសផ្ទះ រួចចុច ស្នើសុំមើលផ្ទះ ដោយជ្រើសកាលបរិច្ឆេទ និងម៉ោងដែលអ្នកចង់បាន (ម៉ោងកម្ពុជា)។ សំណើនៅរង់ចាំ រហូតដល់ភ្នាក់ងារបញ្ជាក់។",
  },
  buying: {
    en: "Browse homes for sale, request a viewing or contact an agent. Before committing, have an independent lawyer check title, ownership eligibility and transfer.",
    km: "មើលផ្ទះសម្រាប់លក់ ស្នើសុំមើលផ្ទះ ឬទាក់ទងភ្នាក់ងារ។ មុនសម្រេចចិត្ត សូមឱ្យមេធាវីឯករាជ្យពិនិត្យប័ណ្ណកម្មសិទ្ធិ សិទ្ធិកាន់កាប់ និងការផ្ទេរ។",
  },
  renting: {
    en: "Choose a rental, then request a viewing or contact an agent. Ask for the deposit, notice period and running costs before you sign.",
    km: "ជ្រើសផ្ទះជួល រួចស្នើសុំមើល ឬទាក់ទងភ្នាក់ងារ។ សូមសួរអំពីប្រាក់កក់ រយៈពេលជូនដំណឹង និងថ្លៃប្រើប្រាស់ មុនចុះកិច្ចសន្យា។",
  },
  demo: {
    en: "UrbanNest is a fictional company built for a software portfolio. Listings, prices and services are invented, and enquiries are not answered.",
    km: "UrbanNest ជាក្រុមហ៊ុនប្រឌិតសម្រាប់ស្នាដៃកម្មវិធី។ បញ្ជីអចលនទ្រព្យ តម្លៃ និងសេវាកម្មគឺប្រឌិត ហើយគ្មានការឆ្លើយតបសំណើទេ។",
  },
  privacy: {
    en: "This chat is not saved by UrbanNest. If you agree to AI understanding, your messages are sent to Google Gemini. Never type personal details here; use the forms instead. See the privacy page.",
    km: "UrbanNest មិនរក្សាទុកការសន្ទនានេះទេ។ ប្រសិនបើអ្នកយល់ព្រមប្រើ AI សាររបស់អ្នកនឹងត្រូវផ្ញើទៅ Google Gemini។ សូមកុំវាយព័ត៌មានផ្ទាល់ខ្លួននៅទីនេះ សូមប្រើទម្រង់បែបបទជំនួស។",
  },
  advice: {
    en: "I can't give mortgage, legal, tax or investment advice, and I make no promises about returns. Please consult a qualified professional.",
    km: "ខ្ញុំមិនអាចផ្តល់ដំបូន្មានអំពីកម្ចី ច្បាប់ ពន្ធ ឬការវិនិយោគទេ ហើយមិនធានាអំពីប្រាក់ចំណេញឡើយ។ សូមពិគ្រោះជាមួយអ្នកជំនាញ។",
  },
};
