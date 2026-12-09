import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { LocationCard } from '../components/LocationCard'
import { api, type Location } from '../lib/api'

/** Used for both /locations/:id and /scan/:code (the URL printed in each QR code). */
export function LocationPage({ mode }: { mode: 'id' | 'scan' }) {
  const { id, code } = useParams()
  const [location, setLocation] = useState<Location | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const path = mode === 'scan' ? `/scan/${code}` : `/locations/${id}`
    api<{ location: Location }>(path)
      .then(({ location }) => setLocation(location))
      .catch((err: Error) => setError(err.message))
  }, [mode, id, code])

  if (error) return <p className="text-red-600">{error}</p>
  if (!location) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="space-y-3">
      {mode === 'scan' && <p className="text-sm text-slate-500">You scanned:</p>}
      <LocationCard location={location} />
    </div>
  )
}
