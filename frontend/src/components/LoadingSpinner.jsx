function LoadingSpinner({ message = "Memuat data..." }) {
  return (
    <div className="state-box loading-state">
      <span className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export default LoadingSpinner;
