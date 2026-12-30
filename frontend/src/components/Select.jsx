// Dropdown with label, optional hint and error message.
// Props: label (required), name, value, onChange, options=[{ value, label }], placeholder
//        (text of the empty first option, e.g. "All locations"), hint, error, required, disabled, id.
import { useId } from 'react'
import Field from './Field.jsx'

// min-h-11 keeps a 44px touch target; text-base stops phones zooming in on focus.
const control =
  'block w-full min-h-11 cursor-pointer rounded-lg border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 transition hover:border-[#063277] focus:border-[#063277] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 aria-invalid:border-2 aria-invalid:border-red-600'

function Select({ label, hint, error, required, id, options = [], placeholder, ...rest }) {
  const autoId = useId()
  const selectId = id || autoId
  return (
    <Field id={selectId} label={label} hint={hint} error={error} required={required}>
      {(aria) => (
        <select className={control} required={required} {...aria} {...rest}>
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