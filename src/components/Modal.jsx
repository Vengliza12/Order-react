import { X } from "lucide-react";

export default function Modal({ title, children, onClose, onSubmit, submitLabel, busy = false }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (!busy && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-heading">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} disabled={busy} aria-label="Close">
            <X size={19} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="modal-fields">{children}</div>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={busy}>
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
