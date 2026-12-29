import { useEffect, useRef, useState } from "react";
// Kept because other pages may still use the cf-* classes from this file.
import "./bits.css";

// One pager for the whole app, so there is a single place to change it.
export { default as Pager } from "./Pagination.jsx";

// If Wada's F2 components (StatusBadge, Alert, Spinner, Pagination) are merged, you can swap these in.
export const CLAIM_LABELS = { SUBMITTED: "Submitted", UNDER_REVIEW: "Under review", APPROVED: "Approved", REJECTED: "Rejected", RETURNED: "Returned", WITHDRAWN: "Withdrawn", EXPIRED: "Expired" };
export const ITEM_LABELS = { OPEN: "Open", CLAIM_PENDING: "Claim pending", APPROVED: "Approved", RETURNED: "Returned", CLOSED: "Closed" };
const TONE = { OPEN: "open", CLAIM_PENDING: "pending", SUBMITTED: "pending", UNDER_REVIEW: "pending", APPROVED: "approved", RETURNED: "returned", REJECTED: "rejected", WITHDRAWN: "returned", EXPIRED: "returned", CLOSED: "returned" };

// Full class names are written out so Tailwind can find them.
const BADGE_STYLES = {
  open: "bg-green-100 text-green-900",
  pending: "bg-orange-100 text-orange-900",
  approved: "bg-blue-100 text-blue-900",
  returned: "bg-slate-200 text-slate-700",
  rejected: "bg-red-100 text-red-900",
};

const ALERT_STYLES = {
  info: "border-[var(--color-primary-tint)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
  success: "border-green-300 bg-green-50 text-green-900",
  error: "border-red-300 bg-red-50 text-red-900",
};

const BUTTON_BASE =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 px-5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const BUTTON_STYLES = {
  primary: "border-[#063277] bg-[#063277] text-white hover:bg-[#04245a]",
  outline: "border-[#063277] bg-white text-[#063277] hover:bg-[var(--color-primary-soft)]",
  danger: "border-red-700 bg-red-700 text-white hover:bg-red-800",
};

const buttonClass = (variant) => `${BUTTON_BASE} ${BUTTON_STYLES[variant]}`;

export function Badge({ status, kind = "claim" }) {
  const labels = kind === "item" ? ITEM_LABELS : CLAIM_LABELS;
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${BADGE_STYLES[TONE[status] || "returned"]}`}>
      {labels[status] || String(status || "Unknown")}
    </span>
  );
}

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";

export function Loading() {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-12 text-slate-600">
      <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#063277] border-t-transparent" aria-hidden="true" />
      Loading…
    </p>
  );
}

export function Alert({ tone = "info", children }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg border p-4 ${ALERT_STYLES[tone] || ALERT_STYLES.info}`}>
      {children}
    </p>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="space-y-3">
      <Alert tone="error">{error?.message || "Something went wrong."}</Alert>
      {onRetry && <button type="button" className={buttonClass("outline")} onClick={onRetry}>Try again</button>}
    </div>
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
    <dialog
      ref={ref}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/60"
      aria-labelledby="cf-dlg-title"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}
    >
      <h2 id="cf-dlg-title" className="text-xl font-semibold">{title}</h2>
      <div className="mt-2 text-slate-700">{children}</div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("outline")} onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="button" className={buttonClass(danger ? "danger" : "primary")} onClick={onConfirm} disabled={busy}>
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