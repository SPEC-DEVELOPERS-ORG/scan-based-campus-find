// Shown when a list has no data. Props: title, message, children (optional action, e.g. a link or Button).
function EmptyState({ title, message, children }) {
  return (
    <div className="empty-state">
      <h2 className="empty-state__title">{title}</h2>
      {message && <p className="empty-state__message">{message}</p>}
      {children}
    </div>
  )
}

export default EmptyState
