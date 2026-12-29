import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, getItem, getVerificationQuestions, submitClaim } from "../api/claims";
import { Alert, Loading } from "../components/Bits";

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

// Shared styles.
const page = "mx-auto max-w-2xl space-y-4 py-6";
const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const btn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 border-[#063277] px-5 font-semibold no-underline transition disabled:cursor-not-allowed disabled:opacity-60";
const primaryBtn = `${btn} bg-[#063277] text-white hover:bg-[#04245a]`;
const outlineBtn = `${btn} bg-white text-[#063277] hover:bg-[var(--color-primary-soft)]`;

function Header() {
  return (
    <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
      <h1 className="text-3xl font-bold tracking-tight">Claim this item</h1>
      <p className="mt-2 text-white/90">Answer the questions to show that it is yours.</p>
    </div>
  );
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
      <div className={page}>
        <Loading />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={page}>
        <Header />
        <Alert tone="error">{loadError}</Alert>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" className={outlineBtn} onClick={load}>Try again</button>
          <Link className={outlineBtn} to="/items">Browse items</Link>
        </div>
      </div>
    );
  }

  const locationName = item && typeof item.location === "object" ? item.location?.name : null;

  return (
    <div className={page}>
      <Header />

      {item && (
        <section className={card} aria-label="Item summary">
          <h2 className="text-xl font-semibold break-words text-slate-900">{item.title}</h2>
          <p className="mt-1 text-sm capitalize text-slate-600">
            {[niceCategory(item.category), locationName].filter(Boolean).join(" · ")}
          </p>
          <Link className="mt-3 inline-block font-semibold text-[var(--color-primary)] underline underline-offset-4" to={`/items/${id}`}>
            View item details
          </Link>
        </section>
      )}

      <Alert tone="info">
        Only the real owner can answer these questions. An administrator will compare your answers with
        the details given by the person who found the item. Answer as exactly as you can.
      </Alert>

      {questions.length === 0 ? (
        <div className={`${card} space-y-4 text-center`}>
          <p>This item has no questions to answer, so it cannot be claimed right now.</p>
          <Link className={outlineBtn} to="/items">Browse items</Link>
        </div>
      ) : (
        <form className={`${card} space-y-5`} onSubmit={handleSubmit} noValidate>
          {formError && <Alert tone="error">{formError}</Alert>}

          {questions.map((q, i) => {
            const value = answers[q.id] || "";
            const err = fieldErrors[q.id];
            const hintId = `hint-${q.id}`;
            const errId = `err-${q.id}`;
            return (
              <div key={q.id}>
                <label htmlFor={`q-${q.id}`} className="mb-2 block font-semibold text-slate-900">
                  {i + 1}. {q.text} <span className="text-red-700" aria-hidden="true">*</span>
                  <span className="sr-only"> (required)</span>
                </label>
                <textarea
                  id={`q-${q.id}`}
                  ref={(el) => (refs.current[q.id] = el)}
                  className={`block w-full resize-y rounded-lg bg-white px-4 py-3 text-slate-900 disabled:bg-slate-100 ${err ? "border-2 border-red-600" : "border border-slate-400"}`}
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
                <p id={hintId} className="mt-1 text-right text-sm text-slate-500">{value.length} / {MAX} characters</p>
                {err && <p id={errId} className="mt-1 text-sm font-semibold text-red-700">{err}</p>}
              </div>
            );
          })}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" className={primaryBtn} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit claim"}
            </button>
            <Link className={outlineBtn} to={`/items/${id}`}>Cancel</Link>
          </div>
        </form>
      )}
    </div>
  );
}