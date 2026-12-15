import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section>
      <h1 className="page-title">Page not found</h1>
      <p>
        <Link to="/claims">Go to claims</Link>
      </p>
    </section>
  )
}

export default NotFound
