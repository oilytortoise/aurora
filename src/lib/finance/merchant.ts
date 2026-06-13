/**
 * Merchant extraction & description cleaning. Turns raw bank narratives like
 * "EFTPOS COUNTDOWN PONSONBY AUCKLAND NZ 1234" into a canonical merchant
 * ("Countdown") plus a tidy description. Pure — no DB.
 */

const PREFIXES =
  /^(eftpos|pos w\/d|pos|visa purchase|visa|mastercard|purchase|payment to|payment|bill payment|direct debit|automatic payment|ap |dd |online|contactless|c\/less|tfr|transfer to|transfer from|debit|credit)\s+/i;

// canonical alias: a lowercased needle -> nicely cased merchant name
const ALIASES: [string, string][] = [
  ["countdown", "Countdown"],
  ["woolworths", "Woolworths"],
  ["new world", "New World"],
  ["pak n save", "Pak'nSave"],
  ["paknsave", "Pak'nSave"],
  ["pak'nsave", "Pak'nSave"],
  ["four square", "Four Square"],
  ["freshchoice", "FreshChoice"],
  ["z energy", "Z Energy"],
  ["bp connect", "BP"],
  ["bp 2go", "BP"],
  ["mobil", "Mobil"],
  ["gull", "Gull"],
  ["caltex", "Caltex"],
  ["waitomo", "Waitomo"],
  ["contact energy", "Contact Energy"],
  ["genesis energy", "Genesis Energy"],
  ["mercury energy", "Mercury Energy"],
  ["meridian", "Meridian Energy"],
  ["electric kiwi", "Electric Kiwi"],
  ["powershop", "Powershop"],
  ["watercare", "Watercare"],
  ["2degrees", "2degrees"],
  ["one nz", "One NZ"],
  ["spark nz", "Spark"],
  ["vodafone", "Vodafone"],
  ["skinny", "Skinny"],
  ["at hop", "AT HOP"],
  ["auckland transport", "AT HOP"],
  ["metlink", "Metlink"],
  ["uber eats", "Uber Eats"],
  ["ubereats", "Uber Eats"],
  ["uber trip", "Uber"],
  ["uber *", "Uber"],
  ["doordash", "DoorDash"],
  ["mcdonald", "McDonald's"],
  ["kfc", "KFC"],
  ["hell pizza", "Hell Pizza"],
  ["dominos", "Domino's"],
  ["subway", "Subway"],
  ["nando", "Nando's"],
  ["netflix", "Netflix"],
  ["spotify", "Spotify"],
  ["disney", "Disney+"],
  ["neon", "Neon"],
  ["amazon prime", "Amazon Prime"],
  ["prime video", "Amazon Prime"],
  ["youtube premium", "YouTube Premium"],
  ["apple.com/bill", "Apple"],
  ["icloud", "Apple iCloud"],
  ["google storage", "Google One"],
  ["google one", "Google One"],
  ["adobe", "Adobe"],
  ["openai", "OpenAI"],
  ["chatgpt", "OpenAI"],
  ["microsoft", "Microsoft"],
  ["les mills", "Les Mills"],
  ["anytime fitness", "Anytime Fitness"],
  ["cityfitness", "CityFitness"],
  ["chemist warehouse", "Chemist Warehouse"],
  ["unichem", "Unichem"],
  ["life pharmacy", "Life Pharmacy"],
  ["aa insurance", "AA Insurance"],
  ["tower insurance", "Tower Insurance"],
  ["southern cross", "Southern Cross"],
  ["the warehouse", "The Warehouse"],
  ["warehouse stationery", "Warehouse Stationery"],
  ["kmart", "Kmart"],
  ["mecca", "Mecca"],
  ["farmers", "Farmers"],
  ["briscoes", "Briscoes"],
  ["noel leeming", "Noel Leeming"],
  ["jb hi-fi", "JB Hi-Fi"],
  ["uniqlo", "Uniqlo"],
  ["cotton on", "Cotton On"],
  ["glassons", "Glassons"],
  ["rebel sport", "Rebel Sport"],
  ["bunnings", "Bunnings"],
  ["mitre 10", "Mitre 10"],
  ["mitre10", "Mitre 10"],
  ["placemakers", "PlaceMakers"],
  ["air new zealand", "Air New Zealand"],
  ["airnz", "Air New Zealand"],
  ["jetstar", "Jetstar"],
  ["booking.com", "Booking.com"],
  ["airbnb", "Airbnb"],
  ["event cinemas", "Event Cinemas"],
  ["hoyts", "Hoyts"],
  ["ticketmaster", "Ticketmaster"],
  ["steam games", "Steam"],
  ["playstation", "PlayStation"],
  ["nintendo", "Nintendo"],
  ["sharesies", "Sharesies"],
  ["hatch", "Hatch"],
  ["kernel", "Kernel"],
  ["just cuts", "Just Cuts"],
  ["rodney wayne", "Rodney Wayne"],
];

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

export function cleanDescription(raw: string): string {
  let s = raw.replace(/\s+/g, " ").trim();
  // strip leading bank prefixes (can stack)
  for (let i = 0; i < 3; i++) {
    const next = s.replace(PREFIXES, "");
    if (next === s) break;
    s = next;
  }
  // strip trailing card masks / long reference numbers / dates
  s = s
    .replace(/\bx{2,}\d{2,}\b/gi, "")
    .replace(/\bcard\s*\d+\b/gi, "")
    .replace(/\b\d{2}\/\d{2}\/\d{2,4}\b/g, "")
    .replace(/\b(ref|reference|auth)[:\s]*\w+\b/gi, "")
    .replace(/\s+nz\b/gi, "")
    .replace(/\b(auckland|wellington|christchurch|hamilton|tauranga|dunedin|akl|wlg|chc)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[-–|]+\s*$/g, "")
    .trim();
  return s || raw.trim();
}

export interface MerchantResult {
  merchant: string;
  description: string;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Match a needle only at alphanumeric boundaries, so "mobil" (fuel) does not
// match inside "mobile" (One NZ Mobile), etc.
function wordish(needle: string, haystack: string): boolean {
  return new RegExp(`(?<![a-z0-9])${escapeRegex(needle)}(?![a-z0-9])`, "i").test(
    haystack,
  );
}

export function extractMerchant(raw: string): MerchantResult {
  const description = cleanDescription(raw);
  const haystack = raw.toLowerCase();
  for (const [needle, canonical] of ALIASES) {
    if (wordish(needle, haystack)) {
      return { merchant: canonical, description };
    }
  }
  // fallback: first 3 meaningful words of the cleaned description
  const words = description.split(/\s+/).filter((w) => w.length > 1).slice(0, 3);
  const merchant = words.length ? titleCase(words.join(" ")) : description;
  return { merchant, description };
}
