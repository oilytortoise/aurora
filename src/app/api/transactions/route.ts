import { getTransactions, type TxnFilters } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const num = (k: string) =>
      searchParams.get(k) ? Number(searchParams.get(k)) : undefined;
    const str = (k: string) => searchParams.get(k) || undefined;
    const filters: TxnFilters = {
      accountId: num("accountId"),
      categoryId: num("categoryId"),
      search: str("search"),
      type: str("type") as TxnFilters["type"],
      flag: str("flag") as TxnFilters["flag"],
      dateFrom: str("dateFrom"),
      dateTo: str("dateTo"),
      page: num("page"),
      pageSize: num("pageSize"),
    };
    return Response.json(await getTransactions(filters));
  } catch (e) {
    console.error("transactions", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
