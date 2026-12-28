import { useEffect, useRef, useState } from 'react'
import { getGrade } from '../api.js'
import { useToast } from '../context/ToastContext.jsx'

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'S'
}

export function StudentDrawer({ student, onClose, onEdit, onDelete }) {
  const { showToast } = useToast()
  const closeBtnRef = useRef(null)
  // useState tracks brief "Copied!" visual confirmation
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    closeBtnRef.current?.focus()
  }, [student.student_id])

  const grade = student.grade || getGrade(student.gpa)
  const gpaPercent = Math.min(100, Math.max(0, (Number(student.gpa) / 4) * 100))

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(student.student_id)
      setCopied(true)
      showToast(`Copied ${student.student_id}`)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      showToast('Clipboard unavailable', 'error')
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Student profile">
        <div className="drawer-header">
          <span className="drawer-kicker">Student Profile</span>
          <button
            ref={closeBtnRef}
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close profile"
          >
            ×
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-hero">
            <div className="avatar avatar-lg">{getInitials(student.name)}</div>
            <div>
              <h3>{student.name}</h3>
              <p>{student.email}</p>
              <div className="drawer-tags">
                <button type="button" className="id-chip" onClick={handleCopyId}>
                  {student.student_id} {copied ? '✓' : '⧉'}
                </button>
                <span className={`pill ${Number(student.enrolled) === 1 ? 'pill-yes' : 'pill-no'}`}>
                  {Number(student.enrolled) === 1 ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          <div className="drawer-metric">
            <div className="drawer-metric-head">
              <span>Academic Standing</span>
              <span className={`grade-badge grade-${grade === 'A+' ? 'Aplus' : grade}`}>
                Grade {grade}
              </span>
            </div>
            <div className="drawer-gpa">{Number(student.gpa).toFixed(2)} <span>/ 4.00 GPA</span></div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${gpaPercent}%` }} />
            </div>
          </div>

          <div className="detail-list">
            <div className="detail-row">
              <span className="detail-label">Numeric ID</span>
              <span className="detail-value">#{student.id}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Department</span>
              <span className="detail-value capitalize">{student.department}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Age</span>
              <span className="detail-value">{student.age} years</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Email</span>
              <span className="detail-value">{student.email}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Enrollment</span>
              <span className="detail-value">
                {Number(student.enrolled) === 1 ? 'Currently Enrolled' : 'Inactive / Alumni'}
              </span>
            </div>
          </div>
        </div>

        <div className="drawer-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose()
              onEdit(student)
            }}
          >
            Edit Record
          </button>
          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={() => {
              onClose()
              onDelete(student)
            }}
          >
            Delete
          </button>
        </div>
      </aside>
    </div>
  )
}
