// Loading indicator. Props: label="Loading" (read by screen readers), inline=false (small, for buttons).
function Spinner({ label = 'Loading', inline = false }) {
  return (
    <span className={`spinner${inline ? ' spinner--inline' : ''}`} role="status">
      <span className="spinner__circle" aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </span>
  )
}

export default Spinner
