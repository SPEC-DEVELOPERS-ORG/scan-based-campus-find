import { Link, useSearchParams } from "react-router-dom";
import { getMyItems, normalizeList } from "../api/claims";
import { Badge, ErrorState, Loading, Pager, formatDate, useLoad } from "../components/Bits";
import "./MyPages.css";

export default function MyItemsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { state, data, error, reload } = useLoad(async () => normalizeList(await getMyItems(page)), [page]);

  return (
    <main className="container my">
      <h1 className="my__title">My items</h1>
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
          <p>You have not reported anything yet.</p>
          <div className="my__actions">
            <Link className="cf-btn cf-btn--primary" to="/report/found">Report found item</Link>
            <Link className="cf-btn cf-btn--outline" to="/report/lost">Report lost item</Link>
          </div>
        </div>
      )}
      {state === "ready" && data.rows.length > 0 && (
        <>
          <ul className="my__list">
            {data.rows.map((item) => (
              <li key={item.id} className="my__card">
                <h2 className="my__card-title">{item.title}</h2>
                <div className="my__meta">
                  <span>{item.reportType === "LOST" ? "Lost item" : "Found item"}</span>
                  <Badge status={item.status} kind="item" />
                  {item.createdAt && <span>Reported {formatDate(item.createdAt)}</span>}
                </div>
                <Link to={`/items/${item.id}`}>View details<span className="sr-only"> of {item.title}</span></Link>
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
