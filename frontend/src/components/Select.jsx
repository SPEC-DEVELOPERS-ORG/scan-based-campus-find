// Dropdown with label, optional hint and error message.
// Props: label (required), name, value, onChange, options=[{ value, label }], placeholder
//        (text of the empty first option, e.g. "All locations"), hint, error, required, disabled, id.
import { useId } from 'react'
import Field from './Field.jsx'

function Select({ label, hint, error, required, id, options = [], placeholder, ...rest }) {
  const autoId = useId()
  const selectId = id || autoId
  return (
    <Field id={selectId} label={label} hint={hint} error={error} required={required}>
      {(aria) => (
        <select className="control" required={required} {...aria} {...rest}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}

export default Select
