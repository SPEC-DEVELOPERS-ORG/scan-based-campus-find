// Message box. Props: type="info" | "success" | "error", title (optional), children.
// Errors use role="alert" so screen readers announce them at once.
function Alert({ type = 'info', title, children }) {
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {title && <p className="alert__title">{title}</p>}
      <div>{children}</div>
    </div>
  )
}

export default Alert
