import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { api, type Location } from '../lib/api'

const CATEGORIES = ['BUILDING', 'OFFICE', 'LAB', 'CLASSROOM', 'LIBRARY', 'CAFETERIA', 'DORMITORY', 'SERVICE', 'OTHER']

export function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    api<{ locations: Location[] }>('/locations')
      .then(({ locations }) => setLocations(locations))
      .catch((err: Error) => setError(err.message))
  }, [])

  useEffect(load, [load])

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    const optional = (key: string) => String(form.get(key) ?? '').trim() || undefined
    setError(null)
    try {
      await api('/locations', {
        method: 'POST',
        body: JSON.stringify({
          name: String(form.get('name')),
          category: String(form.get('category')),
          building: optional('building'),
          floor: optional('floor'),
          description: optional('description'),
        }),
      })
      formEl.reset()
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const input = 'rounded-lg border border-slate-300 px-3 py-2 text-sm'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Locations</h1>

      <form onSubmit={onCreate} className="grid grid-cols-2 gap-3 rounded-xl bg-white p-4 shadow-sm">
        <input name="name" placeholder="Name" required className={input} />
        <select name="category" defaultValue="OTHER" className={input}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input name="building" placeholder="Building (optional)" className={input} />
        <input name="floor" placeholder="Floor (optional)" className={input} />
        <textarea name="description" placeholder="Description (optional)" className={`${input} col-span-2`} />
        <button className="col-span-2 rounded-lg bg-slate-900 py-2 text-sm text-white">Add location</button>
      </form>

      {error && <p className="text-red-600">{error}</p>}

      <table className="w-full overflow-hidden rounded-xl bg-white text-left text-sm shadow-sm">
        <thead className="bg-slate-100 text-slate-600">
          <tr>
            <th className="px-4 py-2">Name</th>
            <th className="px-4 py-2">Category</th>
            <th className="px-4 py-2">Building</th>
          </tr>
        </thead>
        <tbody>
          {locations.map((l) => (
            <tr key={l.id} className="border-t border-slate-100">
              <td className="px-4 py-2">
                <Link to={`/locations/${l.id}`} className="font-medium underline">
                  {l.name}
                </Link>
              </td>
              <td className="px-4 py-2">{l.category}</td>
              <td className="px-4 py-2">{l.building ?? '—'}</td>
            </tr>
          ))}
          {locations.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                No locations yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
