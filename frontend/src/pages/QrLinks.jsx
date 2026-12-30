import { useEffect, useState } from 'react'
import { formatApiError } from '../api/client.js'
import { listLocations } from '../api/locations.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'

function QrLinks() {
  const [locations, setLocations] = useState([])
  const [note, setNote] = useState('')
  useEffect(() => { listLocations().then(setLocations).catch((e) => setNote(formatApiError(e).message)) }, [])

  return (
    <section className="space-y-5 py-6">
      <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="m-0 text-3xl font-bold tracking-tight">QR links</h1>
        <p className="mt-2 text-white/90">Each link opens the found item form with its location already chosen.</p>
      </div>

      {note && <Alert>{note}</Alert>}

      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {locations.map((l) => {
          const url = `${window.location.origin}/report/found?location=${l.id}`
          const copy = () => navigator.clipboard.writeText(url).then(() => setNote(`Copied the link for ${l.name}.`)).catch(() => setNote('Could not copy. Select the link and copy it.'))
          return (
            <li key={l.id} className="flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="m-0 text-lg font-semibold break-words text-slate-900">{l.name}</h2>
              <code className="block w-full rounded-lg bg-slate-100 p-3 text-sm break-all text-slate-700 select-all">{url}</code>
              <div className="mt-auto">
                <Button variant="secondary" onClick={copy}>Copy link</Button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default QrLinks