import Modal from './Modal.jsx';

export default function ConfirmModal({ show, title = 'Are you sure?', message, confirmText = 'Confirm', variant = 'danger', busy = false, onConfirm, onClose }) {
  return (
    <Modal
      show={show}
      title={title}
      onClose={busy ? () => {} : onClose}
      size="modal-sm"
      footer={
        <>
          <button className="btn btn-light" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={`btn btn-${variant}`} onClick={onConfirm} disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2"></span>}
            {confirmText}
          </button>
        </>
      }
    >
      <p className="mb-0">{message}</p>
    </Modal>
  );
}
