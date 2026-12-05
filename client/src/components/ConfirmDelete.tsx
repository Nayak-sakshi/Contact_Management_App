import { useState } from "react";
import type { Contact } from "../api";
import Modal from "./Modal";

export default function ConfirmDelete({
  contact,
  onClose,
  onConfirm,
}: {
  contact: Contact;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Delete contact?" onClose={onClose} size="sm">
      <div className="modal__body">
        <p className="muted">
          <strong className="text">{contact.name}</strong> will be removed from your address book. This can't be undone.
        </p>
        <footer className="modal__foot">
          <button className="btn btn--ghost" onClick={onClose}>
            Keep
          </button>
          <button
            className="btn btn--danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <span className="spinner" />}
            Delete
          </button>
        </footer>
      </div>
    </Modal>
  );
}
