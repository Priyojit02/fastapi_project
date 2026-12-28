import { useActionState, useEffect, useId, useRef } from 'react'
import { createStudent, updateStudent } from '../api.js'
import { useToast } from '../context/ToastContext.jsx'

export function StudentModal({ mode, initialStudent, onClose, onSaved }) {
  const { showToast } = useToast()

  // useId generates unique, accessible label/input IDs automatically
  const formId = useId()
  const titleId = useId()

  // useRef lets us auto-focus the first editable field when the modal opens
  const firstInputRef = useRef(null)

  useEffect(() => {
    firstInputRef.current?.focus()
  }, [mode])

  const initialValues = initialStudent
    ? {
        student_id: initialStudent.student_id,
        id: String(initialStudent.id ?? ''),
        name: initialStudent.name ?? '',
        age: String(initialStudent.age ?? ''),
        department: initialStudent.department ?? '',
        gpa: String(initialStudent.gpa ?? ''),
        enrolled: String(initialStudent.enrolled ?? 1),
        email: initialStudent.email ?? '',
      }
    : {
        student_id: '',
        id: '',
        name: '',
        age: '',
        department: '',
        gpa: '',
        enrolled: '1',
        email: '',
      }

  // React 19 useActionState manages async form submission, error, and pending state
  const [state, formAction, isPending] = useActionState(
    async (_prevState, formData) => {
      const submitted = {
        student_id:
          mode === 'create'
            ? String(formData.get('student_id') || '').trim()
            : initialStudent.student_id,
        id: String(formData.get('id') || ''),
        name: String(formData.get('name') || '').trim(),
        age: String(formData.get('age') || ''),
        department: String(formData.get('department') || '').trim(),
        gpa: String(formData.get('gpa') || ''),
        enrolled: String(formData.get('enrolled') || '1'),
        email: String(formData.get('email') || '').trim(),
      }

      const payload = {
        id: Number(submitted.id),
        name: submitted.name,
        age: Number(submitted.age),
        department: submitted.department,
        gpa: Number(submitted.gpa),
        enrolled: Number(submitted.enrolled),
        email: submitted.email,
      }

      try {
        if (mode === 'create') {
          await createStudent({ student_id: submitted.student_id, ...payload })
          showToast(`Student ${submitted.student_id} created`)
        } else {
          await updateStudent(initialStudent.student_id, payload)
          showToast(`Student ${initialStudent.student_id} updated`)
        }
        await onSaved()
        onClose()
        return { error: '', values: initialValues }
      } catch (err) {
        // Return submitted values so the user's input isn't wiped on a 400/422 error
        return { error: err.message || 'Failed to save student', values: submitted }
      }
    },
    { error: '', values: initialValues },
  )

  const defaults = state.values

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-header">
          <h2 id={titleId}>
            {mode === 'create' ? 'Add New Student' : `Edit ${defaults.student_id}`}
          </h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form action={formAction}>
          <div className="modal-body">
            {state.error && <div className="form-error">{state.error}</div>}
            <div className="form-grid">
              <div className="field">
                <label htmlFor={`${formId}-student_id`}>Student ID</label>
                <input
                  ref={mode === 'create' ? firstInputRef : null}
                  id={`${formId}-student_id`}
                  name="student_id"
                  className="input"
                  required
                  disabled={mode === 'edit'}
                  placeholder="S001"
                  defaultValue={defaults.student_id}
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-id`}>Numeric ID</label>
                <input
                  id={`${formId}-id`}
                  name="id"
                  type="number"
                  min="1"
                  required
                  className="input"
                  placeholder="1"
                  defaultValue={defaults.id}
                />
              </div>
              <div className="field full">
                <label htmlFor={`${formId}-name`}>Full Name</label>
                <input
                  ref={mode === 'edit' ? firstInputRef : null}
                  id={`${formId}-name`}
                  name="name"
                  className="input"
                  required
                  minLength={2}
                  maxLength={50}
                  placeholder="Priyojit Ghosh"
                  defaultValue={defaults.name}
                />
              </div>
              <div className="field full">
                <label htmlFor={`${formId}-email`}>Email</label>
                <input
                  id={`${formId}-email`}
                  name="email"
                  type="email"
                  className="input"
                  required
                  placeholder="priyojit@example.com"
                  defaultValue={defaults.email}
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-department`}>Department</label>
                <input
                  id={`${formId}-department`}
                  name="department"
                  className="input"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Data Science"
                  defaultValue={defaults.department}
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-age`}>Age</label>
                <input
                  id={`${formId}-age`}
                  name="age"
                  type="number"
                  min="1"
                  max="100"
                  required
                  className="input"
                  placeholder="24"
                  defaultValue={defaults.age}
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-gpa`}>GPA (0 – 4)</label>
                <input
                  id={`${formId}-gpa`}
                  name="gpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  required
                  className="input"
                  placeholder="3.9"
                  defaultValue={defaults.gpa}
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-enrolled`}>Status</label>
                <select
                  id={`${formId}-enrolled`}
                  name="enrolled"
                  className="select"
                  defaultValue={String(defaults.enrolled ?? 1)}
                >
                  <option value="1">Enrolled</option>
                  <option value="0">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isPending}>
              {isPending
                ? 'Saving…'
                : mode === 'create'
                  ? 'Create Student'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
