import { Link } from 'react-router-dom'

// Styles for this page only.
const styles = `
.not-found { max-width: 28rem; margin: 3rem auto; padding: 2.5rem 1.5rem; text-align: center; background: #fff; border: 1px solid var(--color-border); border-radius: 16px; }
.not-found__code { margin: 0; font-size: 4rem; font-weight: 700; line-height: 1; color: var(--color-primary); }
.not-found__title { margin: 1rem 0 .5rem; font-size: 1.5rem; }
.not-found__text { margin: 0 0 1.5rem; color: var(--color-text-muted); }
.not-found__link { display: inline-flex; align-items: center; min-height: 44px; padding: 0 1.5rem; font-weight: 600; text-decoration: none; background: var(--color-primary); border-radius: 8px; }
.not-found__link, .not-found__link:hover { color: #fff; }
.not-found__link:hover { background: var(--color-primary-hover); }
`

function NotFound() {
  return (
    <section className="not-found">
      <style>{styles}</style>
      <p className="not-found__code" aria-hidden="true">404</p>
      <h1 className="not-found__title">Page not found</h1>
      <p className="not-found__text">The page you asked for does not exist or has moved.</p>
      <Link className="not-found__link" to="/claims">Go to claims</Link>
    </section>
  )
}

export default NotFound