import { useEffect, useRef } from "react";
import { CloseIcon } from "./Icons.jsx";

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete",
  isBusy,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isBusy) {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isBusy, onCancel]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) onCancel();
      }}
    >
      <div
        className="modal modal-sm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
      >
        <header className="modal-header">
          <h2 id="confirm-dialog-title" className="modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onCancel}
            disabled={isBusy}
            aria-label="Close confirmation dialog"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="modal-body">
          <p id="confirm-dialog-desc" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {message}
          </p>
        </div>

        <footer className="modal-footer">
          <button
            ref={cancelRef}
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isBusy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy ? "Deleting..." : confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
