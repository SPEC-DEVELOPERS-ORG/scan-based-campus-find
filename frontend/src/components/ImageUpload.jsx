import { useState } from 'react'
import { formatApiError } from '../api/client.js'
import { uploadImages } from '../api/items.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']

function ImageUpload({ itemId, max = 3, onDone }) {
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [round, setRound] = useState(0) // changing it empties the file input

  function choose(e) {
    const list = [...e.target.files]
    const bad = list.length > max || list.some((f) => !TYPES.includes(f.type) || f.size > 5 * 1024 * 1024)
    setError(bad ? `Choose up to ${max} JPEG, PNG or WebP images, 5 MB each at most.` : '')
    setFiles(bad ? [] : list)
  }

  async function upload() {
    setBusy(true)
    try {
      await uploadImages(itemId, files)
      setFiles([])
      setRound((n) => n + 1)
      await onDone()
    } catch (err) {
      const { message, fields } = formatApiError(err)
      setError(fields.images || message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <label>Add images (up to {max})
        <input key={round} type="file" multiple accept={TYPES.join(',')} onChange={choose} />
      </label>
      {error && <Alert type="error">{error}</Alert>}
      <Button onClick={upload} disabled={busy || !files.length}>{busy ? 'Uploading…' : 'Upload'}</Button>
    </div>
  )
}

export default ImageUpload
