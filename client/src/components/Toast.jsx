import { CloseIcon } from "./Icons.jsx";

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.tone === "error";

  return (
    <div
      className={`toast ${isError ? "toast-error" : "toast-success"}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
