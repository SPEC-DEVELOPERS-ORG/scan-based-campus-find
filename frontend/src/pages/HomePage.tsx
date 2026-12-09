import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { LocationCard } from '../components/LocationCard'
import { api, type Location } from '../lib/api'

export function HomePage() {
  const [query, setQuery] = useState('')
  const [locations, setLocations] = useState<Location[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      api<{ locations: Location[] }>(`/locations?q=${encodeURIComponent(query)}`)
        .then(({ locations }) => {
          setLocations(locations)
          setError(null)
        })
        .catch((err: Error) => setError(err.message))
    }, 250)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Find a place on campus</h1>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name or building"
        className="w-full rounded-lg border border-slate-300 px-3 py-2"
      />
      {error && <p className="text-red-600">{error}</p>}
      <ul className="space-y-3">
        {locations.map((location) => (
          <li key={location.id}>
            <Link to={`/locations/${location.id}`}>
              <LocationCard location={location} />
            </Link>
          </li>
        ))}
      </ul>
      {!error && locations.length === 0 && <p className="text-slate-500">No locations yet.</p>}
    </div>
  )
}
