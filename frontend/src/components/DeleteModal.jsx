import { useEffect, useId, useRef, useState } from 'react'
import { useToast } from '../context/ToastContext.jsx'

export function DeleteModal({ student, onClose, onConfirm }) {
  const { showToast } = useToast()
  const titleId = useId()
  const cancelBtnRef = useRef(null)
  const [deleting, setDeleting] = useState(false)

  // Focus Cancel by default so pressing Enter accidentally won't delete a record
  useEffect(() => {
    cancelBtnRef.current?.focus()
  }, [])

  const handleConfirm = async () => {
    setDeleting(true)
    try {
      await onConfirm(student.student_id)
      showToast(`Student ${student.student_id} deleted`)
      onClose()
    } catch (err) {
      showToast(err.message || 'Failed to delete student', 'error')
      setDeleting(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-header">
          <h2 id={titleId}>Delete Student</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">
          <p style={{ margin: 0, fontSize: 14, color: '#334155', lineHeight: 1.55 }}>
            Are you sure you want to delete <strong>{student.name}</strong> (
            <code>{student.student_id}</code>)? The row disappears immediately (optimistic UI) and
            rolls back automatically if the API fails.
          </p>
        </div>
        <div className="modal-footer">
          <button
            ref={cancelBtnRef}
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={deleting}
            onClick={handleConfirm}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
