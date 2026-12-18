import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, getItem, getVerificationQuestions, submitClaim } from "../api/claims";
import "./ClaimPage.css";

const MAX = 500;

function niceCategory(value) {
  return value ? value.replace(/_/g, " ").toLowerCase() : "";
}

// Turn an API error into a friendly message (and field errors for 422).
function mapSubmitError(err, questions) {
  const result = { message: "", fields: {} };
  if (!(err instanceof ApiError)) {
    result.message = "Something went wrong. Please try again.";
    return result;
  }
  if (err.status === 403) result.message = "You cannot claim your own item.";
  else if (err.status === 404) result.message = "This item can no longer be claimed.";
  else if (err.status === 409) {
    result.message = /already/i.test(err.message)
      ? "You already have an active claim on this item."
      : "This item can no longer be claimed.";
  } else if (err.status === 422) {
    result.message = "Please check your answers and try again.";
    (err.details || []).forEach((d) => {
      const field = String(d.field || "");
      let q = questions.find((x) => field.includes(String(x.id)));
      if (!q) {
        const m = field.match(/(\d+)/);
        if (m) q = questions[Number(m[1])];
      }
      if (q) result.fields[q.id] = d.message;
      else result.message += ` ${d.message}`;
    });
  } else result.message = err.message;
  return result;
}

export default function ClaimPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [item, setItem] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const refs = useRef({});
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function load() {
    let cancelled = false;
    setState("loading");
    Promise.all([getItem(id), getVerificationQuestions(id)])
      .then(([itemData, qs]) => {
        if (cancelled) return;
        setItem(itemData);
        setQuestions(Array.isArray(qs) ? qs : []);
        setState("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err.status === 404 || err.status === 409
            ? "This item can no longer be claimed."
            : err.status === 403
              ? "You cannot claim your own item."
              : err.message || "We could not load this page."
        );
        setState("error");
      });
    return () => {
      cancelled = true;
    };
  }

  useEffect(load, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  function focusFirst(errors) {
    const first = questions.find((q) => errors[q.id]);
    if (first) refs.current[first.id]?.focus();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    // Quick checks on the client. The server still decides.
    const errors = {};
    questions.forEach((q) => {
      const text = (answers[q.id] || "").trim();
      if (!text) errors[q.id] = "Please answer this question.";
      else if (text.length > MAX) errors[q.id] = `Please use ${MAX} characters or fewer.`;
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setFormError("Please answer every question.");
      focusFirst(errors);
      return;
    }

    setSubmitting(true);
    try {
      await submitClaim(
        id,
        questions.map((q) => ({ questionId: q.id, answerText: answers[q.id].trim() }))
      );
      if (mounted.current) navigate("/my/claims", {
        state: { success: "Claim submitted. An administrator will review your answers." },
      });
    } catch (err) {
      const mapped = mapSubmitError(err, questions);
      setFormError(mapped.message);
      setFieldErrors(mapped.fields);
      focusFirst(mapped.fields);
      setSubmitting(false); // keep the user's answers
    }
  }

  if (state === "loading") {
    return (
      <main className="container claim">
        <p role="status" className="claim__status">
          <span className="claim__spinner" aria-hidden="true" /> Loadingâ€¦
        </p>
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="container claim">
        <h1 className="claim__title">Claim this item</h1>
        <p role="alert" className="claim__alert claim__alert--error">{loadError}</p>
        <div className="claim__actions">
          <button type="button" className="claim__btn claim__btn--outline" onClick={load}>Try again</button>
          <Link className="claim__btn claim__btn--outline" to="/items">Browse items</Link>
        </div>
      </main>
    );
  }

  const locationName = item && typeof item.location === "object" ? item.location?.name : null;

  return (
    <main className="container claim">
      <h1 className="claim__title">Claim this item</h1>

      {item && (
        <section className="claim__card" aria-label="Item summary">
          <h2 className="claim__card-title">{item.title}</h2>
          <p className="claim__muted">
            {[niceCategory(item.category), locationName].filter(Boolean).join(" Â· ")}
          </p>
          <Link to={`/items/${id}`}>View item details</Link>
        </section>
      )}

      <p className="claim__alert claim__alert--info">
        Only the real owner can answer these questions. An administrator will compare your answers with
        the details given by the person who found the item. Answer as exactly as you can.
      </p>

      {questions.length === 0 ? (
        <div className="claim__empty">
          <p>This item has no questions to answer, so it cannot be claimed right now.</p>
          <Link className="claim__btn claim__btn--outline" to="/items">Browse items</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p role="alert" className="claim__alert claim__alert--error">{formError}</p>
          )}

          {questions.map((q, i) => {
            const value = answers[q.id] || "";
            const err = fieldErrors[q.id];
            const hintId = `hint-${q.id}`;
            const errId = `err-${q.id}`;
            return (
              <div className="claim__field" key={q.id}>
                <label htmlFor={`q-${q.id}`} className="claim__label">
                  {i + 1}. {q.text} <span aria-hidden="true">*</span>
                  <span className="claim__sr"> (required)</span>
                </label>
                <textarea
                  id={`q-${q.id}`}
                  ref={(el) => (refs.current[q.id] = el)}
                  className={`claim__textarea${err ? " claim__textarea--error" : ""}`}
                  rows={4}
                  maxLength={MAX}
                  value={value}
                  onChange={(e) => {
                    setAnswers((a) => ({ ...a, [q.id]: e.target.value }));
                    if (err) setFieldErrors((f) => ({ ...f, [q.id]: "" }));
                  }}
                  aria-invalid={err ? "true" : "false"}
                  aria-describedby={err ? `${hintId} ${errId}` : hintId}
                  disabled={submitting}
                />
                <p id={hintId} className="claim__hint">{value.length} / {MAX} characters</p>
                {err && <p id={errId} className="claim__error">{err}</p>}
              </div>
            );
          })}

          <div className="claim__actions">
            <button type="submit" className="claim__btn claim__btn--primary" disabled={submitting}>
              {submitting ? (<><span className="claim__spinner" aria-hidden="true" /> Submittingâ€¦</>) : "Submit claim"}
            </button>
            <Link className="claim__btn claim__btn--outline" to={`/items/${id}`}>Cancel</Link>
          </div>
        </form>
      )}
    </main>
  );
}
