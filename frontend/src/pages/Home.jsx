import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Home.css";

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
    <div className="container home">
      <section className="home__hero" aria-labelledby="home-title">
        <h1 id="home-title" className="home__title">Find what you lost. Return what you found.</h1>
        <p className="home__lead">
          CampusFind is the university lost and found. Search the items that were handed in, or report
          something you found so its owner can get it back.
        </p>

        <form className="home__search" role="search" onSubmit={onSearch}>
          <label className="home__label" htmlFor="home-q">Search found items</label>
          <div className="home__row">
            <input
              id="home-q"
              className="home__input"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="For example: black wallet"
              maxLength={100}
            />
            <button className="home__btn home__btn--primary" type="submit">Search</button>
          </div>
        </form>

        <div className="home__actions">
          <Link className="home__btn home__btn--outline" to="/report/found">Report found item</Link>
          <Link className="home__btn home__btn--outline" to="/report/lost">Report lost item</Link>
          <Link className="home__link" to="/items">Browse all items</Link>
        </div>
      </section>

      <section className="home__section" aria-labelledby="how-title">
        <h2 id="how-title" className="home__h2">How it works</h2>
        <ol className="home__steps">
          {STEPS.map((s) => (
            <li key={s.title} className="home__step">
              <h3 className="home__step-title">{s.title}</h3>
              <p className="home__step-text">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="home__note" aria-labelledby="privacy-title">
        <h2 id="privacy-title" className="home__h3">Your privacy</h2>
        <p>
          Private details and verification questions are never shown on public pages. They are only used to
          check the real owner. ID cards and documents are never listed publicly: please hand them to the
          lost and found desk.
        </p>
      </section>
    </div>
  );
}
