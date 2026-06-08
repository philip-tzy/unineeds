function ConfirmDialog({
  isOpen,
  title = "Konfirmasi",
  message,
  confirmLabel = "Ya",
  cancelLabel = "Batal",
  isLoading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="dialog-actions">
          <button className="button-secondary" type="button" disabled={isLoading} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button className="button-danger" type="button" disabled={isLoading} onClick={onConfirm}>
            {isLoading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
