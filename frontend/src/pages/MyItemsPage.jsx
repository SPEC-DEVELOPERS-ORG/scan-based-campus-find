import { Link, useSearchParams } from "react-router-dom";
import { getMyItems, normalizeList } from "../api/claims";
import { Badge, ErrorState, Loading, Pager, formatDate, useLoad } from "../components/Bits";

const btn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 border-[#063277] px-5 font-semibold no-underline transition";
const primaryBtn = `${btn} bg-[#063277] text-white! hover:bg-[#04245a]`;
const outlineBtn = `${btn} bg-white text-[#063277]! hover:bg-[var(--color-primary-soft)]`;
const emptyBox = "space-y-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-700";

export default function MyItemsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { state, data, error, reload } = useLoad(async () => normalizeList(await getMyItems(page)), [page]);

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-6">
      <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="m-0 text-3xl font-bold tracking-tight">My items</h1>
        <p className="mt-2 text-white/90">The lost and found items you have reported.</p>
      </div>

      {state === "loading" && <Loading />}
      {state === "error" && <ErrorState error={error} onRetry={reload} />}

      {state === "ready" && data.rows.length === 0 && page > 1 && (
        <div className={emptyBox}>
          <p>There are no results on this page.</p>
          <button type="button" className={primaryBtn} onClick={() => setParams({ page: "1" })}>
            Back to first page
          </button>
        </div>
      )}

      {state === "ready" && data.rows.length === 0 && page === 1 && (
        <div className={emptyBox}>
          <p>You have not reported anything yet.</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link className={primaryBtn} to="/report/found">Report found item</Link>
            <Link className={outlineBtn} to="/report/lost">Report lost item</Link>
          </div>
        </div>
      )}

      {state === "ready" && data.rows.length > 0 && (
        <>
          <ul className="m-0 list-none space-y-3 p-0">
            {data.rows.map((item) => (
              <li key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="m-0 text-lg font-semibold break-words text-slate-900">{item.title}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                  <span className="font-semibold">{item.reportType === "LOST" ? "Lost item" : "Found item"}</span>
                  <Badge status={item.status} kind="item" />
                  {item.createdAt && <span>Reported {formatDate(item.createdAt)}</span>}
                </div>
                <Link className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)] underline underline-offset-4" to={`/items/${item.id}`}>
                  View details<span className="sr-only"> of {item.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages}
            onChange={(p) => { setParams({ page: String(p) }); window.scrollTo(0, 0); }} />
        </>
      )}
    </div>
  );
}