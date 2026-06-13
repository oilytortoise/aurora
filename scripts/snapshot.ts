/**
 * Recomputes derived state from the transaction ledger: transfer flags,
 * recurring subscriptions, anomalies, account balances, and net-worth
 * snapshots. Safe to run any time.
 *
 *   npm run snapshot
 */

import { recomputeDerived } from "../src/lib/finance/import-service";

(async () => {
  console.log("Recomputing snapshots + derived state…");
  await recomputeDerived();
  console.log("✓ Done.");
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
