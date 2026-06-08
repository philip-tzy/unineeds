function EmptyState({ title, message, action }) {
  return (
    <div className="state-box">
      {title && <h2>{title}</h2>}
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export default EmptyState;
