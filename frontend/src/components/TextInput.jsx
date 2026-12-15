// Single-line input with label, optional hint and error message.
// Props: label (required), name, value, onChange, type="text", hint, error, required, disabled,
//        autoComplete, id (optional), and any other native input prop.
import { useId } from 'react'
import Field from './Field.jsx'

function TextInput({ label, hint, error, required, id, type = 'text', ...rest }) {
  const autoId = useId()
  const inputId = id || autoId
  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required}>
      {(aria) => <input className="control" type={type} required={required} {...aria} {...rest} />}
    </Field>
  )
}

export default TextInput
