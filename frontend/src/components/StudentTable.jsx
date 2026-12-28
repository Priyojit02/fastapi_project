import { memo } from 'react'
import { getGrade } from '../api.js'

function gradeClass(grade) {
  if (grade === 'A+') return 'grade-badge grade-Aplus'
  if (grade === 'A') return 'grade-badge grade-A'
  if (grade === 'B') return 'grade-badge grade-B'
  return 'grade-badge grade-F'
}

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'S'
  )
}

const AVATAR_TONES = ['tone-indigo', 'tone-emerald', 'tone-amber', 'tone-sky', 'tone-violet']
function getTone(id = '') {
  const sum = [...String(id)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return AVATAR_TONES[sum % AVATAR_TONES.length]
}

// React.memo skips re-renders when unrelated UI state (e.g. theme/drawer) changes
export const StudentTable = memo(function StudentTable({
  students,
  viewMode,
  isStale,
  onSelect,
  onEdit,
  onDelete,
}) {
  if (viewMode === 'grid') {
    return (
      <div className={`card-grid ${isStale ? 'is-stale' : ''}`}>
        {students.map((student) => {
          const grade = student.grade || getGrade(student.gpa)
          const gpaPct = Math.min(100, Math.max(0, (Number(student.gpa) / 4) * 100))
          return (
            <article
              key={student.student_id}
              className="student-card"
              onClick={() => onSelect(student)}
            >
              <div className="student-card-top">
                <div className={`avatar ${getTone(student.student_id)}`}>
                  {getInitials(student.name)}
                </div>
                <span className="id-cell">{student.student_id}</span>
              </div>

              <div className="student-card-name">{student.name}</div>
              <div className="student-email">{student.email}</div>

              <div className="student-card-meta">
                <span className="pill">{student.department}</span>
                <span
                  className={`pill ${Number(student.enrolled) === 1 ? 'pill-yes' : 'pill-no'}`}
                >
                  {Number(student.enrolled) === 1 ? 'Enrolled' : 'Inactive'}
                </span>
              </div>

              <div className="student-card-gpa">
                <div className="gpa-wrap">
                  <span>{Number(student.gpa).toFixed(2)} GPA</span>
                  <span className={gradeClass(grade)}>{grade}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${gpaPct}%` }} />
                </div>
              </div>

              <div
                className="student-card-actions"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEdit(student)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-ghost-danger btn-sm"
                  onClick={() => onDelete(student)}
                >
                  Delete
                </button>
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  return (
    <div className={`table-wrap ${isStale ? 'is-stale' : ''}`}>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Student</th>
            <th>Department</th>
            <th>Age</th>
            <th>GPA &amp; Grade</th>
            <th>Status</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const grade = student.grade || getGrade(student.gpa)
            return (
              <tr
                key={student.student_id}
                className="clickable-row"
                onClick={() => onSelect(student)}
              >
                <td className="id-cell">{student.student_id}</td>
                <td>
                  <div className="student-identity">
                    <div className={`avatar avatar-sm ${getTone(student.student_id)}`}>
                      {getInitials(student.name)}
                    </div>
                    <div>
                      <div className="student-name">{student.name}</div>
                      <div className="student-email">{student.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="pill">{student.department}</span>
                </td>
                <td className="tabular">{student.age}</td>
                <td>
                  <span className="gpa-wrap">
                    <span className="tabular">{Number(student.gpa).toFixed(2)}</span>
                    <span className={gradeClass(grade)}>{grade}</span>
                  </span>
                </td>
                <td>
                  <span
                    className={`pill ${Number(student.enrolled) === 1 ? 'pill-yes' : 'pill-no'}`}
                  >
                    <span className="pill-dot" aria-hidden="true" />
                    {Number(student.enrolled) === 1 ? 'Enrolled' : 'Inactive'}
                  </span>
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEdit(student)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-sm"
                      onClick={() => onDelete(student)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
})
