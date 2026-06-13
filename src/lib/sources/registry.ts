import type { Source } from "../db/schema";
import type { SourceAdapter } from "./types";
import { anzAdapter } from "./anz-adapter";
import { revolutAdapter } from "./revolut-adapter";
import { doshAdapter } from "./dosh-adapter";

/**
 * Akahu live-sync placeholder. Implements the SAME SourceAdapter interface as
 * the CSV adapters (kind: "live") — when built, it fetches from Akahu's REST
 * API and emits NormalizedTransaction[] exactly like the CSV adapters, so the
 * entire downstream pipeline (dedupe → categorize → detect → persist) is
 * reused unchanged. This is the seam.
 */
const akahuAdapter: SourceAdapter = {
  source: "akahu",
  kind: "live",
  label: "Akahu (live — coming soon)",
  async fetchTransactions() {
    throw new Error(
      "Akahu live sync isn't enabled yet. Connect a bank from Settings once Akahu is configured.",
    );
  },
};

const manualAdapter: SourceAdapter = {
  source: "manual",
  kind: "file",
  label: "Manual",
  async fetchTransactions() {
    return [];
  },
};

export const ADAPTERS: Record<Source, SourceAdapter> = {
  anz_csv: anzAdapter,
  revolut_csv: revolutAdapter,
  dosh_csv: doshAdapter,
  akahu: akahuAdapter,
  manual: manualAdapter,
};

export function getAdapter(source: Source): SourceAdapter {
  return ADAPTERS[source];
}

/** Sources the user can import from a CSV file today. */
export const CSV_SOURCES: { source: Source; label: string }[] = [
  { source: "anz_csv", label: "ANZ" },
  { source: "revolut_csv", label: "Revolut" },
  { source: "dosh_csv", label: "Dosh" },
];
