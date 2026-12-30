import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const STEPS = [
  {
    title: "Search or report",
    text: "Lost something? Search the found items. Found something? Report it with a photo and where you left it.",
  },
  {
    title: "Prove it is yours",
    text: "Answer a few questions that only the real owner can answer. An administrator reviews your answers.",
  },
  {
    title: "Collect it",
    text: "When your claim is approved, go to the lost and found desk to pick up your item.",
  },
];

const reportBtn =
  "inline-flex min-h-14 flex-1 items-center justify-center rounded-lg px-5 font-semibold text-white no-underline shadow-md transition focus-visible:outline-3 focus-visible:outline-offset-2";

export default function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  function onSearch(e) {
    e.preventDefault();
    const term = q.trim();
    // The items page reads the search text from the URL (?q=...).
    navigate(term ? `/items?q=${encodeURIComponent(term)}` : "/items");
  }

  return (
    <div className="-mt-6">
      {/* Full-width hero: text on the left, campus picture on the right */}
      <section className="relative mx-[calc(50%-50vw)] bg-[#e6f0fc]" aria-labelledby="home-title">
        <img
          src="/campus.jpg"
          alt=""
          className="h-56 w-full object-cover md:absolute md:top-0 md:right-0 md:h-[calc(100%-5rem)] md:w-[55%] md:[mask-image:linear-gradient(to_right,transparent,black_30%)]"
        />

        <div className="container relative flex items-center py-8 md:min-h-[36rem] md:pb-10">
          <div className="w-full max-w-lg">
            <h1 id="home-title" className="text-4xl font-extrabold leading-tight tracking-tight text-[#063277] sm:text-5xl lg:text-6xl">
              Jimma University
              <br />
              Lost &amp; Found
            </h1>
            <p className="mt-4 text-lg font-medium italic text-[var(--color-primary)]">
              Real items. Real people. A more connected campus.
            </p>

            <form
              className="mt-6 flex gap-2 rounded-xl border border-[var(--color-primary-tint)] bg-white shadow-md"
              role="search"
              onSubmit={onSearch}
            >
              <label className="sr-only" htmlFor="home-q">Search found items</label>
              <input
                id="home-q"
                className="min-w-0 flex-1 rounded-l-xl px-5 py-4 text-slate-900 placeholder:text-slate-500"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search found items"
                maxLength={100}
              />
              <button
                className="w-16 cursor-pointer rounded-xl bg-[#063277] text-2xl text-white transition hover:bg-[#04245a]"
                type="submit"
                aria-label="Search"
              >
                &rarr;
              </button>
            </form>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Link className={`${reportBtn} bg-[#063277] hover:bg-[#04245a]`} to="/report/lost">
                Report a lost item
              </Link>
              <Link className={`${reportBtn} bg-[#0b4aa8] hover:bg-[#04245a]`} to="/report/found">
                Report a found item
              </Link>
            </div>
          </div>
        </div>

        {/* Blue wave with the university motto */}
        <div className="relative md:-mt-6">
          <svg className="block h-12 w-full" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 40 C240 0 480 0 720 28 S1200 70 1440 8 V80 H0 Z" fill="#0b4aa8" />
            <path d="M0 58 C240 12 480 12 720 40 S1200 80 1440 24 V80 H0 Z" fill="#063277" />
          </svg>
          <div className="bg-[#063277] pb-5">
            <p className="container font-serif text-2xl italic text-white sm:text-3xl">
              We are in the Community!
              <span className="mt-2 block h-0.5 w-40 rounded bg-[var(--color-accent)]" />
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8 text-center">
        <Link className="inline-block py-2 font-semibold text-[var(--color-primary)] underline underline-offset-4" to="/items">
          Browse all items
        </Link>
      </div>

      <section className="mt-12" aria-labelledby="how-title">
        <h2 id="how-title" className="text-center text-2xl font-bold text-slate-900">How it works</h2>
        <ol className="mt-6 grid list-none gap-4 p-0 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#063277] font-bold text-white"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10 rounded-xl border border-slate-300 bg-slate-100 p-6" aria-labelledby="privacy-title">
        <h2 id="privacy-title" className="text-lg font-semibold text-slate-900">Your privacy</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          Private details and verification questions are never shown on public pages. They are only used to
          check the real owner. ID cards and documents are never listed publicly: please hand them to the
          lost and found desk.
        </p>
      </section>
    </div>
  );
}
