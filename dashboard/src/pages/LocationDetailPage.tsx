import { QRCodeSVG } from 'qrcode.react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, scanUrl, type Location, type QrCode } from '../lib/api'

type LocationWithQr = Location & { qrCodes: QrCode[] }

export function LocationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [location, setLocation] = useState<LocationWithQr | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    api<{ location: LocationWithQr }>(`/locations/${id}`)
      .then(({ location }) => setLocation(location))
      .catch((err: Error) => setError(err.message))
  }, [id])

  useEffect(load, [load])

  async function onCreateQr(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formEl = event.currentTarget
    const label = String(new FormData(formEl).get('label') ?? '').trim() || undefined
    try {
      await api(`/locations/${id}/qr-codes`, { method: 'POST', body: JSON.stringify({ label }) })
      formEl.reset()
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function onDelete() {
    if (!confirm('Delete this location and all its QR codes?')) return
    try {
      await api(`/locations/${id}`, { method: 'DELETE' })
      navigate('/')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (error) return <p className="text-red-600">{error}</p>
  if (!location) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-slate-500">
        ← Locations
      </Link>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{location.name}</h1>
          <p className="text-slate-600">
            {location.category}
            {location.building && ` · ${location.building}`}
            {location.floor && ` · Floor ${location.floor}`}
          </p>
        </div>
        <button onClick={onDelete} className="text-sm text-red-600">
          Delete
        </button>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">QR codes</h2>
        <form onSubmit={onCreateQr} className="flex gap-2">
          <input
            name="label"
            placeholder="Where the tag goes, e.g. Main entrance"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-slate-900 px-4 text-sm text-white">Generate QR code</button>
        </form>
        <div className="grid grid-cols-3 gap-4">
          {location.qrCodes.map((qr) => (
            <figure key={qr.id} className="rounded-xl bg-white p-4 text-center shadow-sm">
              <QRCodeSVG value={scanUrl(qr.code)} size={140} className="mx-auto" />
              <figcaption className="mt-2 text-sm">
                <p className="font-medium">{qr.label ?? 'Unlabelled'}</p>
                <p className="text-slate-500">
                  {qr.code} · {qr.scanCount} scans
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
        {location.qrCodes.length === 0 && <p className="text-sm text-slate-500">No QR codes yet.</p>}
      </section>
    </div>
  )
}
