/**
 * Seed definitions for categories + the auto-categorization rule set.
 * NZ-merchant aware. Kept free of DB/`@/` imports so scripts (tsx) can import
 * it via a relative path.
 */

export type Bucket = "needs" | "wants" | "savings" | "income" | null;

export interface CategorySeed {
  slug: string;
  name: string;
  icon: string; // lucide-react icon name
  color: string;
  bucket: Bucket;
  isIncome?: boolean;
}

export const CATEGORY_SEED: CategorySeed[] = [
  // Income
  { slug: "salary", name: "Salary", icon: "Banknote", color: "#34d399", bucket: "income", isIncome: true },
  { slug: "interest", name: "Interest", icon: "PiggyBank", color: "#10b981", bucket: "income", isIncome: true },
  { slug: "other-income", name: "Other Income", icon: "HandCoins", color: "#6ee7b7", bucket: "income", isIncome: true },

  // Needs
  { slug: "rent", name: "Rent", icon: "Home", color: "#a78bfa", bucket: "needs" },
  { slug: "groceries", name: "Groceries", icon: "ShoppingCart", color: "#22d3ee", bucket: "needs" },
  { slug: "utilities", name: "Power & Water", icon: "Zap", color: "#fbbf24", bucket: "needs" },
  { slug: "internet-phone", name: "Internet & Phone", icon: "Wifi", color: "#60a5fa", bucket: "needs" },
  { slug: "transport", name: "Transport", icon: "TrainFront", color: "#818cf8", bucket: "needs" },
  { slug: "fuel", name: "Fuel", icon: "Fuel", color: "#f59e0b", bucket: "needs" },
  { slug: "insurance", name: "Insurance", icon: "ShieldCheck", color: "#38bdf8", bucket: "needs" },
  { slug: "health", name: "Health", icon: "HeartPulse", color: "#f87171", bucket: "needs" },
  { slug: "home", name: "Home & Hardware", icon: "Hammer", color: "#c084fc", bucket: "needs" },
  { slug: "fees", name: "Bank Fees", icon: "Receipt", color: "#94a3b8", bucket: "needs" },

  // Wants
  { slug: "eating-out", name: "Eating Out", icon: "UtensilsCrossed", color: "#ec4899", bucket: "wants" },
  { slug: "cafe", name: "Coffee & Cafés", icon: "Coffee", color: "#fb7185", bucket: "wants" },
  { slug: "entertainment", name: "Entertainment", icon: "Clapperboard", color: "#e879f9", bucket: "wants" },
  { slug: "subscriptions", name: "Subscriptions", icon: "Repeat", color: "#a855f7", bucket: "wants" },
  { slug: "shopping", name: "Shopping", icon: "ShoppingBag", color: "#f472b6", bucket: "wants" },
  { slug: "travel", name: "Travel", icon: "Plane", color: "#2dd4bf", bucket: "wants" },
  { slug: "fitness", name: "Fitness", icon: "Dumbbell", color: "#4ade80", bucket: "wants" },
  { slug: "personal-care", name: "Personal Care", icon: "Sparkles", color: "#fda4af", bucket: "wants" },
  { slug: "gifts", name: "Gifts & Donations", icon: "Gift", color: "#d946ef", bucket: "wants" },

  // Savings
  { slug: "savings-transfer", name: "Savings", icon: "PiggyBank", color: "#34d399", bucket: "savings" },
  { slug: "investments", name: "Investments", icon: "TrendingUp", color: "#22c55e", bucket: "savings" },

  // Neutral
  { slug: "transfers", name: "Transfers", icon: "ArrowLeftRight", color: "#64748b", bucket: null },
  { slug: "uncategorized", name: "Uncategorized", icon: "CircleHelp", color: "#6b7280", bucket: null },
];

export interface RuleSeed {
  pattern: string;
  slug: string;
  matchType?: "keyword" | "merchant_exact" | "regex" | "amount_sign";
  priority?: number;
}

const kw = (slug: string, patterns: string[], priority = 10): RuleSeed[] =>
  patterns.map((pattern) => ({ pattern, slug, matchType: "keyword", priority }));

export const RULE_SEED: RuleSeed[] = [
  ...kw("salary", ["salary", "payroll", "wages", "pay run", "fortnightly pay"]),
  ...kw("interest", ["interest", "credit interest"]),
  ...kw("groceries", [
    "countdown", "woolworths", "new world", "pak n save", "paknsave", "pak'nsave",
    "four square", "freshchoice", "fresh choice", "supervalue", "moore wilson",
  ]),
  ...kw("fuel", ["z energy", "bp connect", "bp 2go", "mobil", "gull", "caltex", "npd", "waitomo", "allied petroleum"]),
  ...kw("cafe", ["coffee", "cafe", "café", "espresso", "mojo", "columbus", "esquires", "starbucks", "the bakehouse", "roastery"]),
  ...kw("eating-out", [
    "uber eats", "ubereats", "doordash", "mcdonald", "kfc", "burger", "pizza", "dominos", "hell pizza",
    "sushi", "nando", "wendy", "subway", "restaurant", "thai", "indian", "ramen", "dumpling", "tavern", "eatery",
  ]),
  ...kw("utilities", ["contact energy", "genesis energy", "mercury energy", "meridian", "nova energy", "electric kiwi", "powershop", "watercare", "frank energy"]),
  ...kw("internet-phone", ["2degrees", "spark nz", "one nz", "vodafone", "skinny", "slingshot", "orcon", "bigpipe", "broadband", "nowtv internet"]),
  ...kw("transport", ["at hop", "at metro", "auckland transport", "metlink", "snapper", "uber trip", "uber *", "zoomy", "ola", "taxi", "intercity", "transdev"]),
  ...kw("insurance", ["aa insurance", "tower insurance", "ami insurance", "state insurance", "southern cross", "partners life", "nib", "fidelity life", "cove insurance"]),
  ...kw("health", ["pharmacy", "chemist warehouse", "unichem", "life pharmacy", "medical centre", "dental", "dentist", "physio", "optometrist", "white cross", "radius"]),
  ...kw("home", ["bunnings", "mitre 10", "mitre10", "placemakers", "resene", "freedom furniture", "nood", "early settler"]),
  ...kw("fees", ["account fee", "monthly fee", "atm fee", "overdraft", "service fee", "transaction fee", "foreign fee"]),
  ...kw("subscriptions", [
    "netflix", "spotify", "disney", "neon", "prime video", "amazon prime", "youtube premium", "apple.com/bill",
    "icloud", "google storage", "google one", "microsoft", "adobe", "dropbox", "audible", "patreon", "twitch", "openai", "chatgpt",
  ]),
  ...kw("fitness", ["les mills", "anytime fitness", "snap fitness", "jetts", "cityfitness", "f45", "crossfit", "yoga"]),
  ...kw("shopping", [
    "kmart", "the warehouse", "warehouse stationery", "mecca", "farmers", "briscoes", "noel leeming", "jb hi-fi",
    "harvey norman", "uniqlo", "cotton on", "glassons", "hallenstein", "smiths city", "rebel sport", "torpedo7",
  ]),
  ...kw("travel", ["air new zealand", "airnz", "jetstar", "qantas", "booking.com", "airbnb", "hotel", "expedia", "flight centre", "house of travel", "trainline"]),
  ...kw("entertainment", ["event cinemas", "hoyts", "reading cinemas", "ticketmaster", "ticketek", "steam games", "playstation", "nintendo", "eb games", "iticket"]),
  ...kw("personal-care", ["hairdresser", "barber", "just cuts", "rodney wayne", "nail", "day spa", "massage", "beauty"]),
  ...kw("gifts", ["givealittle", "red cross", "oxfam", "donation", "world vision", "spca"]),
  ...kw("savings-transfer", ["to savings", "online savings", "serious saver", "savings transfer"]),
  ...kw("investments", ["sharesies", "hatch", "kernel", "kiwisaver", "investnow", "simplicity", "smartshares"]),
];

export const CATEGORY_BY_SLUG = new Map(CATEGORY_SEED.map((c) => [c.slug, c]));

export const BUCKET_META: Record<
  "needs" | "wants" | "savings",
  { label: string; target: number; color: string }
> = {
  needs: { label: "Needs", target: 50, color: "#22d3ee" },
  wants: { label: "Wants", target: 30, color: "#ec4899" },
  savings: { label: "Savings", target: 20, color: "#34d399" },
};
