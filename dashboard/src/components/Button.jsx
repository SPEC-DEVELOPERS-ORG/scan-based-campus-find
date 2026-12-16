// Button. Props: variant="primary" | "secondary" | "danger", loading=false, disabled=false,
//   block=false (full width), type="button", onClick, children.
// While loading the button is disabled (no double submit) and shows a spinner.
import Spinner from './Spinner.jsx'

function Button({ variant = 'primary', loading = false, disabled = false, block = false, type = 'button', children, ...rest }) {
  const className = `btn btn--${variant}${block ? ' btn--block' : ''}`
  return (
    <button className={className} type={type} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Spinner inline label="Please wait" />}
      <span>{children}</span>
    </button>
  )
}

export default Button
