import { memo } from 'react'
import { getGrade } from '../api.js'

function gradeClass(grade) {
  if (grade === 'A+') return 'grade-badge grade-Aplus'
  if (grade === 'A') return 'grade-badge grade-A'
  if (grade === 'B') return 'grade-badge grade-B'
  return 'grade-badge grade-F'
}

// React.memo prevents unnecessary table re-renders when unrelated UI state (like toasts) changes
export const StudentTable = memo(function StudentTable({ students, isStale, onEdit, onDelete }) {
  return (
    <div className={`table-wrap ${isStale ? 'is-stale' : ''}`}>
      <table>
        <thead>
          <tr>
            <th>Student ID</th>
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
              <tr key={student.student_id}>
                <td className="id-cell">{student.student_id}</td>
                <td>
                  <div className="student-name">{student.name}</div>
                  <div className="student-email">{student.email}</div>
                </td>
                <td>
                  <span className="pill">{student.department}</span>
                </td>
                <td>{student.age}</td>
                <td>
                  <span className="gpa-wrap">
                    {Number(student.gpa).toFixed(2)}
                    <span className={gradeClass(grade)}>{grade}</span>
                  </span>
                </td>
                <td>
                  <span
                    className={`pill ${Number(student.enrolled) === 1 ? 'pill-yes' : 'pill-no'}`}
                  >
                    {Number(student.enrolled) === 1 ? 'Enrolled' : 'Inactive'}
                  </span>
                </td>
                <td>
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
