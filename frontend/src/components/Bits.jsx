import { useEffect, useRef, useState } from "react";
import "./bits.css";

// If Wada's F2 components (StatusBadge, Alert, Spinner, Pagination) are merged, you can swap these in.
export const CLAIM_LABELS = { SUBMITTED: "Submitted", UNDER_REVIEW: "Under review", APPROVED: "Approved", REJECTED: "Rejected", RETURNED: "Returned", WITHDRAWN: "Withdrawn", EXPIRED: "Expired" };
export const ITEM_LABELS = { OPEN: "Open", CLAIM_PENDING: "Claim pending", APPROVED: "Approved", RETURNED: "Returned", CLOSED: "Closed" };
const TONE = { OPEN: "open", CLAIM_PENDING: "pending", SUBMITTED: "pending", UNDER_REVIEW: "pending", APPROVED: "approved", RETURNED: "returned", REJECTED: "rejected", WITHDRAWN: "returned", EXPIRED: "returned", CLOSED: "returned" };

export function Badge({ status, kind = "claim" }) {
  const labels = kind === "item" ? ITEM_LABELS : CLAIM_LABELS;
  return <span className={`cf-badge cf-badge--${TONE[status] || "returned"}`}>{labels[status] || String(status || "Unknown")}</span>;
}

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";

export function Loading() {
  return <p role="status" className="cf-loading"><span className="cf-spinner" aria-hidden="true" /> Loading…</p>;
}

export function ErrorState({ error, onRetry }) {
  return (
    <div>
      <p role="alert" className="cf-alert cf-alert--error">{error?.message || "Something went wrong."}</p>
      {onRetry && <button type="button" className="cf-btn cf-btn--outline" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function Alert({ tone = "info", children }) {
  return <p role={tone === "error" ? "alert" : "status"} className={`cf-alert cf-alert--${tone}`}>{children}</p>;
}

export function Pager({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav className="cf-pager" aria-label="Pagination">
      <button type="button" className="cf-btn cf-btn--outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button type="button" className="cf-btn cf-btn--outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

// Native <dialog>: traps focus, closes with Escape, returns focus to the opener.
export function ConfirmDialog({ open, title, children, confirmLabel, danger, busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="cf-dlg" aria-labelledby="cf-dlg-title"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}>
      <h2 id="cf-dlg-title" className="cf-dlg__title">{title}</h2>
      <div>{children}</div>
      <div className="cf-dlg__actions">
        <button type="button" className="cf-btn cf-btn--outline" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="button" className={`cf-btn ${danger ? "cf-btn--danger" : "cf-btn--primary"}`} onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

// Loads data with loading / ready / error state. Call reload() after an action.
export function useLoad(fn, deps) {
  const [s, setS] = useState({ state: "loading", data: null, error: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    let off = false;
    setS((p) => ({ ...p, state: "loading" }));
    fn().then((data) => { if (!off) setS({ state: "ready", data, error: null }); })
      .catch((error) => { if (!off) setS({ state: "error", data: null, error }); });
    return () => { off = true; };
  }, [...deps, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...s, reload: () => setN((x) => x + 1) };
}
