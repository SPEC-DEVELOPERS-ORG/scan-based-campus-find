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
    <section className="stack">
      <h1 className="page-title">QR links</h1>
      {note && <Alert>{note}</Alert>}
      <ul>
        {locations.map((l) => {
          const url = `${window.location.origin}/report/found?location=${l.id}`
          const copy = () => navigator.clipboard.writeText(url).then(() => setNote(`Copied the link for ${l.name}.`)).catch(() => setNote('Could not copy. Select the link and copy it.'))
          return (
            <li key={l.id}>
              <strong>{l.name}</strong><br /><code>{url}</code><br />
              <Button variant="secondary" onClick={copy}>Copy link</Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default QrLinks
