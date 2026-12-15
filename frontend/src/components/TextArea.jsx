// Multi-line input with label, optional hint and error message.
// Props: label (required), name, value, onChange, rows=4, hint, error, required, disabled, id,
//        and any other native textarea prop.
import { useId } from 'react'
import Field from './Field.jsx'

function TextArea({ label, hint, error, required, id, rows = 4, ...rest }) {
  const autoId = useId()
  const inputId = id || autoId
  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required}>
      {(aria) => <textarea className="control" rows={rows} required={required} {...aria} {...rest} />}
    </Field>
  )
}

export default TextArea
