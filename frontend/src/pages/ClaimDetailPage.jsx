import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getClaim, withdrawClaim } from "../api/claims";
import { Alert, Badge, ConfirmDialog, ErrorState, Loading, formatDate, useLoad } from "../components/Bits";
import "./MyPages.css";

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
    <main className="container my">
      <p><Link to="/my/claims">← Back to my claims</Link></p>
      <h1 className="my__title">Claim details</h1>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      {state === "loading" && <Loading />}
      {state === "error" && (
        <ErrorState error={error?.status === 404 ? { message: "We could not find this claim." } : error} onRetry={reload} />
      )}
      {state === "ready" && claim && (
        <>
          <section className="my__card" aria-label="Item summary">
            <h2 className="my__card-title">{claim.item?.title || "Item"}</h2>
            <div className="my__meta">
              <Badge status={claim.status} />
              {claim.submittedAt && <span>Claimed {formatDate(claim.submittedAt)}</span>}
            </div>
            {claim.item?.id && <Link to={`/items/${claim.item.id}`}>View item</Link>}
          </section>

          <Alert tone="info">{NEXT_STEP[claim.status] || "Check back later for updates."}</Alert>
          {note && (
            <section className="my__section">
              <h2 className="my__h2">Note from the administrator</h2>
              <p className="my__a">{note}</p>
            </section>
          )}

          <section className="my__section">
            <h2 className="my__h2">Your answers</h2>
            {answers.length === 0 ? <p>No answers to show.</p> : (
              <ol className="my__qa">
                {answers.map((a, i) => (
                  <li key={a.questionId || i}>
                    <p className="my__q">{a.questionText || a.question?.text || (typeof a.question === "string" ? a.question : `Question ${i + 1}`)}</p>
                    <p className="my__a">{a.answerText}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {(claim.status === "SUBMITTED" || claim.status === "UNDER_REVIEW") && (
            <div className="my__actions">
              <button type="button" className="cf-btn cf-btn--danger" onClick={() => setConfirm(true)}>Withdraw claim</button>
            </div>
          )}
          <ConfirmDialog open={confirm} danger busy={busy} title="Withdraw this claim?" confirmLabel="Withdraw claim"
            onConfirm={doWithdraw} onCancel={() => setConfirm(false)}>
            <p>You are about to withdraw your claim for “{claim.item?.title}”. You can make a new claim later if the item is still available.</p>
          </ConfirmDialog>
        </>
      )}
    </main>
  );
}
