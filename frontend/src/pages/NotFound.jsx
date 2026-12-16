import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section>
      <h1 className="page-title">Page not found</h1>
      <p>We could not find the page you were looking for.</p>
      <p>
        <Link to="/">Go to the home page</Link>
      </p>
    </section>
  )
}

export default NotFound
