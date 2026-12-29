/**
 * Kairos Studio demo catalogs + similarity map + email-sequence builder.
 *
 * This is the "message skeleton" layer: structure and pairings are
 * hardcoded here (the part a human designs), phrasing is templated
 * from product facts. In the production n8n version an LLM fills the
 * sentences; the structure never changes.
 */

export type DemoKind = "roofing" | "ecommerce";

export interface CatalogItem {
  id: string;
  name: string;
  category: string;
  priceLabel: string;
  blurb: string;
  detail: string;
  bullets: string[];
  /** One specific sentence used in Email #1. */
  sentence: string;
  /** One specific question used in Email #1. */
  question: string;
  /** Proof point used in Email #2. */
  proof: string;
  /** Why the similar item is worth a look (Email #1). */
  similarWhy: string;
  image: string;
  similarIds: string[];
}

export const DEMO_META: Record<
  DemoKind,
  { brand: string; fromName: string; tagline: string }
> = {
  roofing: {
    brand: "Apex Roofing",
    fromName: "Maya from Apex Roofing",
    tagline: "Roofing & home services",
  },
  ecommerce: {
    brand: "Northwind Supply",
    fromName: "The Northwind team",
    tagline: "Everyday carry & footwear",
  },
};

const ROOF_IMG = "/images";
const SHOP_IMG = "/images";

export const CATALOGS: Record<DemoKind, CatalogItem[]> = {
  roofing: [
    {
      id: "metal-roof",
      name: "Standing Seam Metal Roof",
      category: "Roof replacement",
      priceLabel: "$12,800 avg. installed",
      blurb: "40-year warranty, storm-proof seams, pays for itself in energy savings.",
      detail:
        "Hidden-fastener standing seams shed water and snow instead of trapping it, so leaks that start at fasteners on other roofs simply never start here. Cool-roof finishes reflect heat, cutting summer cooling bills by up to 25%.",
      bullets: ["40-year manufacturer warranty", "Class-4 hail impact rating", "Up to 25% lower cooling costs", "Installed in 2–3 days"],
      sentence:
        "The standing seam system carries a 40-year warranty and is rated for hail that would dent most other roofs.",
      question: "Is the roof you're replacing over 20 years old, or are you already seeing active leaks?",
      proof: "We installed 140+ metal roofs in the metro area last year — most homeowners recoup the upgrade in energy savings within 8–10 years.",
      similarWhy: "Architectural Shingles run about 20% cheaper for similar durability if budget is the deciding factor",
      image: `${ROOF_IMG}/roof-metal.jpg`,
      similarIds: ["shingles-premium", "metal-coating"],
    },
    {
      id: "shingles-premium",
      name: "Architectural Shingles",
      category: "Roof replacement",
      priceLabel: "$8,400 avg. installed",
      blurb: "The dimensional look homeowners love, at the best value per square foot.",
      detail:
        "Layered architectural shingles give you the depth and shadow lines of cedar shake without the maintenance. Modern algae-resistant granules keep them looking new for decades, and most installs finish in a single day.",
      bullets: ["Lifetime limited warranty", "Algae-resistant, stays clean", "Wind-rated to 130 mph", "Most installs done in 1 day"],
      sentence:
        "Architectural shingles give you that dimensional cedar-shake look with none of the upkeep, and they're our best value per square foot.",
      question: "Are you planning to stay in the home long-term, or is this mainly about curb appeal before a sale?",
      proof: "Architectural shingles are 80% of what we install — we keep them in stock, so most roofs are done within a week of signing.",
      similarWhy: "Standing Seam Metal costs more up front but eliminates re-roofing for 40 years",
      image: `${ROOF_IMG}/roof-shingles.jpg`,
      similarIds: ["metal-roof", "flat-membrane"],
    },
    {
      id: "clay-tile",
      name: "Clay Tile Roof",
      category: "Roof replacement",
      priceLabel: "$16,900 avg. installed",
      blurb: "Timeless Mediterranean curb appeal that can outlast the house.",
      detail:
        "Clay barrel tile is effectively permanent — kiln-fired tile doesn't rot, fade, or burn, and individual tiles can be replaced decades later. It's the roof of choice for Mediterranean and Spanish-style homes in hot, sunny climates.",
      bullets: ["50+ year service life", "Fireproof and fade-proof", "Excellent heat insulation", "Individual tiles replaceable"],
      sentence:
        "Clay tile is effectively permanent — it doesn't rot, fade, or burn, and a single broken tile can be swapped out decades later.",
      question: "Is your home Mediterranean or Spanish-style, or are you going for that look from scratch?",
      proof: "Our oldest clay tile install in the area is 31 years old and still under its original warranty paperwork.",
      similarWhy: "Standing Seam Metal delivers a similar long-life, premium feel at a lower installed cost",
      image: `${ROOF_IMG}/roof-tile.jpg`,
      similarIds: ["metal-roof", "shingles-premium"],
    },
    {
      id: "flat-membrane",
      name: "Flat Roof Membrane (TPO)",
      category: "Commercial & flat roofs",
      priceLabel: "$7,200 avg. installed",
      blurb: "Seam-welded white membrane for flat and low-slope roofs.",
      detail:
        "Heat-welded TPO seams are stronger than the sheet itself, so the weak points that cause most flat-roof leaks are welded out of existence. The white surface reflects heat and typically qualifies for energy incentives.",
      bullets: ["Heat-welded, watertight seams", "Reflective white surface", "Energy incentives available", "20-year warranty options"],
      sentence:
        "Because the seams are heat-welded, they're actually stronger than the sheet itself — the usual leak points are engineered out.",
      question: "Is this a commercial property, or a flat section over a garage or addition at home?",
      proof: "We've re-roofed 60+ flat commercial roofs in the last three years, most without closing the business for a single day.",
      similarWhy: "A restorative Metal Roof Coating can extend a sound flat roof 10+ years at roughly half the cost of replacement",
      image: `${ROOF_IMG}/roof-flat.jpg`,
      similarIds: ["metal-coating", "shingles-premium"],
    },
    {
      id: "metal-coating",
      name: "Metal Roof Coating",
      category: "Restoration & maintenance",
      priceLabel: "$3,900 avg. applied",
      blurb: "Restore and protect an existing metal roof — without replacing it.",
      detail:
        "A professional-grade elastomeric coating seals seams, stops rust creep, and reflects heat. If your metal roof is structurally sound but chalky, rusty, or leaking at seams, coating typically extends its life 10–15 years for a fraction of replacement cost.",
      bullets: ["Extends roof life 10–15 years", "Seals seams and stops rust", "Reflective, lowers cooling costs", "Fraction of replacement cost"],
      sentence:
        "If the panels are still sound, a proper coating seals the seams and stops rust creep for a fraction of what replacement costs.",
      question: "Is your current metal roof leaking at the seams, or mainly looking tired and rusty?",
      proof: "Most coating jobs we do are on roofs quoted $15k+ for replacement elsewhere — owners are usually relieved there's a smarter option.",
      similarWhy: "A full Standing Seam replacement is the permanent fix if the current panels are shot",
      image: `${ROOF_IMG}/roof-coating.jpg`,
      similarIds: ["metal-roof", "flat-membrane"],
    },
  ],
  ecommerce: [
    {
      id: "velocity-runner",
      name: "Velocity Runner",
      category: "Footwear",
      priceLabel: "$139",
      blurb: "Carbon-plated daily trainer built for tempo days and race day.",
      detail:
        "A nitrogen-infused foam midsole returns energy with every stride while the carbon plate keeps you rolling forward. Breathable engineered mesh upper, 8mm drop, 238 grams — the shoe our run club reaches for most.",
      bullets: ["Carbon propulsion plate", "Nitrogen-infused foam midsole", "238 g — race-day light", "Recycled mesh upper"],
      sentence:
        "The carbon plate and nitrogen foam combo is why our run club keeps re-ordering these — legs feel fresher at mile 10 than mile 2.",
      question: "Are you training for a specific race, or mainly logging daily miles?",
      proof: "4.9 stars from 2,300+ runners, and 87% say their times improved within the first month.",
      similarWhy: "The Court Classic is the everyday counterpart — same comfort story, clean leather look that goes with everything",
      image: `${SHOP_IMG}/shoe-runner.jpg`,
      similarIds: ["court-classic", "trail-blazer"],
    },
    {
      id: "court-classic",
      name: "Court Classic",
      category: "Footwear",
      priceLabel: "$95",
      blurb: "Minimal white leather sneaker that goes with literally everything.",
      detail:
        "Full-grain leather upper over a cushioned OrthoLite insole, with a natural rubber cupsole that grips without marking floors. The shoe that disappears into every outfit — and the one people ask about most.",
      bullets: ["Full-grain leather upper", "OrthoLite cushioned insole", "Non-marking rubber outsole", "Goes with every outfit"],
      sentence:
        "It's the white sneaker our stylists reach for daily — clean enough for dinner, comfortable enough for 20k steps.",
      question: "Looking for one pair to wear everywhere, or building a small rotation?",
      proof: "Our best-selling shoe three years running, with a 96% keep rate after the first week.",
      similarWhy: "The Velocity Runner if you want the same all-day comfort with real athletic performance",
      image: `${SHOP_IMG}/shoe-court.jpg`,
      similarIds: ["velocity-runner", "trail-blazer"],
    },
    {
      id: "trail-blazer",
      name: "Trail Blazer GTX",
      category: "Footwear",
      priceLabel: "$165",
      blurb: "Waterproof trail runner with grip for mud, rock, and creek crossings.",
      detail:
        "A waterproof-breathable membrane keeps feet dry through creek crossings while 4mm lugs bite into loose descents. Rock plate in the forefoot, gusseted tongue to keep the trail out, and enough cushion for ultras.",
      bullets: ["Waterproof GTX membrane", "4mm multidirectional lugs", "Forefoot rock plate", "Gusseted anti-debris tongue"],
      sentence:
        "The waterproof membrane plus aggressive lugs is the combo our trail team trusts for mud season and creek crossings alike.",
      question: "Mostly local trails, or are you pointing at something bigger like a mountain ultra?",
      proof: "Worn by finishers at two 100k races last season — zero blisters reported, which our team takes as a point of pride.",
      similarWhy: "Pair it with the Everyday Backpack and your whole trail kit is sorted in one order",
      image: `${SHOP_IMG}/shoe-trail.jpg`,
      similarIds: ["velocity-runner", "backpack-25l"],
    },
    {
      id: "backpack-25l",
      name: "Everyday Backpack 25L",
      category: "Bags",
      priceLabel: "$79",
      blurb: "25L everyday carry with a padded 16\" laptop vault.",
      detail:
        "A suspended, padded sleeve protects a 16-inch laptop from corner impacts, while the main compartment swallows a change of clothes, gym kit, and lunch. Water-resistant shell, magnetic top pocket, and a luggage pass-through for travel days.",
      bullets: ["Padded 16\" laptop vault", "Water-resistant shell", "Luggage pass-through", "25L — fits under the seat"],
      sentence:
        "The suspended laptop vault is the detail people notice first — your laptop floats, so drops onto a corner don't end the day.",
      question: "Commute-and-gym hybrid, or mainly travel and office days?",
      proof: "Rated 4.8/5 by 1,900+ commuters, and our most-gifted item every December.",
      similarWhy: "The Aurora Headphones round out the commute — noise-canceling silence for the train ride in",
      image: `${SHOP_IMG}/backpack.jpg`,
      similarIds: ["headphones-aurora", "trail-blazer"],
    },
    {
      id: "headphones-aurora",
      name: "Aurora Wireless Headphones",
      category: "Audio",
      priceLabel: "$249",
      blurb: "40-hour noise-canceling headphones with studio-tuned sound.",
      detail:
        "Adaptive noise cancellation samples your surroundings 200 times per second and adjusts. Custom 40mm drivers tuned flat in our lab, memory-foam earcups that stay comfortable on red-eyes, and 40 hours between charges — 10 minutes plugged in buys 5 hours back.",
      bullets: ["Adaptive ANC, 200 samples/sec", "40-hour battery life", "10-min charge = 5 hours", "Memory-foam earcups"],
      sentence:
        "The adaptive noise cancellation is the headline, but owners rave most about wearing them for an entire cross-country flight without the usual ear fatigue.",
      question: "Mostly for flights and focus work, or everyday listening?",
      proof: "4.9 stars from 3,100+ reviews, with 'worth every penny' the most common phrase in them.",
      similarWhy: "The Everyday Backpack carries them perfectly — there's a dedicated padded pocket sized for exactly this",
      image: `${SHOP_IMG}/headphones.jpg`,
      similarIds: ["backpack-25l", "velocity-runner"],
    },
  ],
};

export function getItem(demo: DemoKind, itemId: string): CatalogItem | undefined {
  return CATALOGS[demo].find((i) => i.id === itemId);
}

export function getSimilar(demo: DemoKind, item: CatalogItem): CatalogItem {
  const first = item.similarIds
    .map((id) => getItem(demo, id))
    .find((i): i is CatalogItem => Boolean(i));
  return first ?? item;
}

export interface LeadEmail {
  label: string;
  delay: string;
  subject: string;
  body: string;
}

const firstName = (name?: string | null) => {
  const n = (name ?? "").trim().split(/\s+/)[0];
  return n ? n : "there";
};

/**
 * Build the 3-email recovery sequence for a captured lead.
 * Structure is fixed; product facts fill the slots. References the
 * visitor's clicked product lightly, exactly once per email.
 */
export function buildEmailSequence(opts: {
  demo: DemoKind;
  name?: string | null;
  primary: CatalogItem;
  similar: CatalogItem;
}): LeadEmail[] {
  const { demo, primary, similar } = opts;
  const meta = DEMO_META[demo];
  const hi = `Hi ${firstName(opts.name)} —`;

  if (demo === "roofing") {
    return [
      {
        label: "Email #1 · The quote touch",
        delay: "~45 seconds after signup",
        subject: `Your ${primary.name} quote — quick numbers inside`,
        body: `${hi} saw you were looking at the ${primary.name} on our site. ${primary.sentence}\n\nIf you're comparing options, the ${similar.name} is worth a look — ${primary.similarWhy}.\n\nQuick question: ${primary.question}\n\nHappy to put exact numbers on your roof — no pressure either way.\n\n— ${meta.fromName}`,
      },
      {
        label: "Email #2 · The alternative angle",
        delay: "~4 minutes later",
        subject: `Worth a look too: ${similar.name}`,
        body: `${hi} circling back on the ${similar.name} idea from my last note. ${similar.sentence}\n\n${similar.proof}\n\nWant me to hold a slot for a free inspection this week? It takes about 20 minutes and you keep the written quote either way.\n\n— ${meta.fromName}`,
      },
      {
        label: "Email #3 · The soft close",
        delay: "~10 minutes later",
        subject: "Should I check back next month?",
        body: `${hi} no worries at all if the timing isn't right — roofs have a way of becoming urgent at the worst moments.\n\nWant me to check back next month, or is there a better time to reach you?\n\n— ${meta.fromName}`,
      },
    ];
  }

  return [
    {
      label: "Email #1 · The recommendation",
      delay: "~45 seconds after signup",
      subject: `You were eyeing the ${primary.name} — here's 15% off`,
      body: `${hi} saw you checking out the ${primary.name}. ${primary.sentence}\n\nIf you're comparing, the ${similar.name} is worth a look — ${primary.similarWhy}.\n\nHere's 15% off your first order with code WELCOME15, on us.\n\nQuick question: ${primary.question}\n\n— ${meta.fromName}`,
    },
    {
      label: "Email #2 · The alternative angle",
      delay: "~4 minutes later",
      subject: `Also popular: ${similar.name}`,
      body: `${hi} circling back — most people who look at the ${primary.name} end up comparing it with the ${similar.name}. ${similar.sentence}\n\n${similar.proof}\n\nBoth ship free with WELCOME15, and returns are free for 60 days if the fit isn't right.\n\n— ${meta.fromName}`,
    },
    {
      label: "Email #3 · The soft close",
      delay: "~10 minutes later",
      subject: "Your 10% code is still here",
      body: `${hi} your WELCOME15 code doesn't expire this week, so no rush at all.\n\nWant me to nudge you when the ${primary.name} is back in your size, or when there's a sale?\n\n— ${meta.fromName}`,
    },
  ];
}
