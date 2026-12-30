import { Link, useLocation, useSearchParams } from "react-router-dom";
import { getMyClaims, normalizeList } from "../api/claims";
import { Alert, Badge, ErrorState, Loading, formatDate, useLoad } from "../components/Bits";
import Pagination from "../components/Pagination";

const primaryBtn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 border-[#063277] bg-[#063277] px-5 font-semibold text-white no-underline transition hover:bg-[#04245a]";
const emptyBox = "space-y-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-700";

export default function MyClaimsPage() {
  const location = useLocation();
  const success = location.state?.success; // set by the claim form (F11)
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { state, data, error, reload } = useLoad(async () => normalizeList(await getMyClaims(page)), [page]);

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-6">
      <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="text-3xl font-bold tracking-tight">My claims</h1>
        <p className="mt-2 text-white/90">Follow the status of the items you have claimed.</p>
      </div>

      {success && <Alert tone="success">{success}</Alert>}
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
          <p>You have not claimed any item yet. Search the found items and claim yours.</p>
          <Link className={primaryBtn} to="/items">Browse items</Link>
        </div>
      )}

      {state === "ready" && data.rows.length > 0 && (
        <>
          <ul className="list-none space-y-3 p-0">
            {data.rows.map((c) => (
              <li key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold break-words text-slate-900">{c.item?.title || "Item"}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                  <Badge status={c.status} />
                  {c.submittedAt && <span>Claimed {formatDate(c.submittedAt)}</span>}
                  {c.decidedAt && <span>Decided {formatDate(c.decidedAt)}</span>}
                </div>
                <Link className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)] underline underline-offset-4" to={`/my/claims/${c.id}`}>
                  View claim<span className="sr-only"> for {c.item?.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={data.page} totalPages={data.totalPages}
            onChange={(p) => { setParams({ page: String(p) }); window.scrollTo(0, 0); }} />
        </>
      )}
    </div>
  );
}