import { Link, useLocation, useSearchParams } from "react-router-dom";
import { getMyClaims, normalizeList } from "../api/claims";
import { Alert, Badge, ErrorState, Loading, Pager, formatDate, useLoad } from "../components/Bits";
import "./MyPages.css";

export default function MyClaimsPage() {
  const location = useLocation();
  const success = location.state?.success; // set by the claim form (F11)
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { state, data, error, reload } = useLoad(async () => normalizeList(await getMyClaims(page)), [page]);

  return (
    <main className="container my">
      <h1 className="my__title">My claims</h1>
      {success && <Alert tone="success">{success}</Alert>}
      {state === "loading" && <Loading />}
      {state === "error" && <ErrorState error={error} onRetry={reload} />}
      {state === "ready" && data.rows.length === 0 && page > 1 && (
        <div className="my__empty">
          <p>There are no results on this page.</p>
          <button type="button" className="cf-btn cf-btn--primary" onClick={() => setParams({ page: "1" })}>
            Back to first page
          </button>
        </div>
      )}
      {state === "ready" && data.rows.length === 0 && page === 1 && (
        <div className="my__empty">
          <p>You have not claimed any item yet. Search the found items and claim yours.</p>
          <Link className="cf-btn cf-btn--primary" to="/items">Browse items</Link>
        </div>
      )}
      {state === "ready" && data.rows.length > 0 && (
        <>
          <ul className="my__list">
            {data.rows.map((c) => (
              <li key={c.id} className="my__card">
                <h2 className="my__card-title">{c.item?.title || "Item"}</h2>
                <div className="my__meta">
                  <Badge status={c.status} />
                  {c.submittedAt && <span>Claimed {formatDate(c.submittedAt)}</span>}
                  {c.decidedAt && <span>Decided {formatDate(c.decidedAt)}</span>}
                </div>
                <Link to={`/my/claims/${c.id}`}>View claim<span className="sr-only"> for {c.item?.title}</span></Link>
              </li>
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages}
            onChange={(p) => { setParams({ page: String(p) }); window.scrollTo(0, 0); }} />
        </>
      )}
    </main>
  );
}
