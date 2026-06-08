function ErrorMessage({ message, action }) {
  return (
    <div className="state-box error-state">
      <p>{message || "Terjadi kesalahan."}</p>
      {action}
    </div>
  );
}

export default ErrorMessage;
