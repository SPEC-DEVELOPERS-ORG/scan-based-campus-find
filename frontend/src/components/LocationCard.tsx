import type { Location } from '../lib/api'

export function LocationCard({ location }: { location: Location }) {
  const where = [location.building, location.floor && `Floor ${location.floor}`].filter(Boolean).join(' · ')

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{location.category}</p>
      <h2 className="text-lg font-semibold">{location.name}</h2>
      {where && <p className="text-sm text-slate-600">{where}</p>}
      {location.description && <p className="mt-2 text-sm">{location.description}</p>}
    </article>
  )
}
