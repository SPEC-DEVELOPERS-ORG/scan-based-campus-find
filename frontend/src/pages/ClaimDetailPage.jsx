import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getClaim, withdrawClaim } from "../api/claims";
import { Alert, Badge, ConfirmDialog, ErrorState, Loading, formatDate, useLoad } from "../components/Bits";

// Status names come from docs/api/claims.md.
const NEXT_STEP = {
  SUBMITTED: "An administrator is reviewing your answers. You can withdraw the claim until it is decided.",
  APPROVED: "Your claim was approved. Go to the lost and found desk to collect it.",
  REJECTED: "Your claim was not approved. If you think this is a mistake, contact the lost and found desk.",
  RETURNED: "This item was returned to you.",
  UNDER_REVIEW: "An administrator is reviewing your answers. You can withdraw the claim until it is decided.",
  WITHDRAWN: "You withdrew this claim.",
  EXPIRED: "The collection period for this claim has ended. Contact the lost and found desk.",
};

// Shared styles, matching the claim form page.
const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const heading = "text-lg font-semibold text-slate-900";

export default function ClaimDetailPage() {
  const { id } = useParams();
  const { state, data: claim, error, reload } = useLoad(() => getClaim(id), [id]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { tone, text }

  async function doWithdraw() {
    setBusy(true);
    try {
      await withdrawClaim(id);
      setMessage({ tone: "success", text: "Your claim was withdrawn." });
      reload();
    } catch (err) {
      setMessage({
        tone: "error",
        text: err.status === 409 ? "This claim can no longer be withdrawn." : err.message,
      });
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  const answers = claim?.answers || [];
  const note = claim?.reviewNote;

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-6">
      <Link className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)] underline underline-offset-4" to="/my/claims">
        Back to my claims
      </Link>

      <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="text-3xl font-bold tracking-tight">Claim details</h1>
        <p className="mt-2 text-white/90">Check the status of your claim and what to do next.</p>
      </div>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      {state === "loading" && <Loading />}
      {state === "error" && (
        <ErrorState error={error?.status === 404 ? { message: "We could not find this claim." } : error} onRetry={reload} />
      )}

      {state === "ready" && claim && (
        <>
          <section className={card} aria-label="Item summary">
            <h2 className="text-xl font-semibold break-words text-slate-900">{claim.item?.title || "Item"}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <Badge status={claim.status} />
              {claim.submittedAt && <span>Claimed {formatDate(claim.submittedAt)}</span>}
            </div>
            {claim.item?.id && (
              <Link className="mt-3 inline-block font-semibold text-[var(--color-primary)] underline underline-offset-4" to={`/items/${claim.item.id}`}>
                View item
              </Link>
            )}
          </section>

          <Alert tone="info">{NEXT_STEP[claim.status] || "Check back later for updates."}</Alert>

          {note && (
            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 sm:p-6">
              <h2 className="text-lg font-semibold">Note from the administrator</h2>
              <p className="mt-2 whitespace-pre-wrap break-words">{note}</p>
            </section>
          )}

          <section className={card}>
            <h2 className={heading}>Your answers</h2>
            {answers.length === 0 ? (
              <p className="mt-2 text-slate-600">No answers to show.</p>
            ) : (
              <ol className="mt-3 list-decimal divide-y divide-slate-200 pl-5">
                {answers.map((a, i) => (
                  <li key={a.questionId || i} className="py-3">
                    <p className="font-semibold text-slate-900">
                      {a.questionText || a.question?.text || (typeof a.question === "string" ? a.question : `Question ${i + 1}`)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{a.answerText}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {(claim.status === "SUBMITTED" || claim.status === "UNDER_REVIEW") && (
            <div>
              <button
                type="button"
                className="min-h-11 w-full cursor-pointer rounded-lg border-2 border-red-700 bg-white px-5 font-semibold text-red-700 transition hover:bg-red-50 sm:w-auto"
                onClick={() => setConfirm(true)}
              >
                Withdraw claim
              </button>
            </div>
          )}

          <ConfirmDialog open={confirm} danger busy={busy} title="Withdraw this claim?" confirmLabel="Withdraw claim"
            onConfirm={doWithdraw} onCancel={() => setConfirm(false)}>
            <p>You are about to withdraw your claim for “{claim.item?.title}”. You can make a new claim later if the item is still available.</p>
          </ConfirmDialog>
        </>
      )}
    </div>
  );
}