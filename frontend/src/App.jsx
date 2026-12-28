import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { API_URL } from './api.js'
import { ApiInfoBar } from './components/ApiInfoBar.jsx'
import { DeleteModal } from './components/DeleteModal.jsx'
import { StudentModal } from './components/StudentModal.jsx'
import { StudentTable } from './components/StudentTable.jsx'
import { useStudents } from './hooks/useStudents.js'

export default function App() {
  const {
    students,
    totalStudents,
    loading,
    slowLoad,
    error,
    apiStatus,
    departmentInput,
    deferredDepartment,
    isStaleFilter,
    isPending,
    sortBy,
    order,
    page,
    limit,
    dispatch,
    startTransition,
    loadStudents,
    removeStudent,
  } = useStudents()

  // useRef for DOM focus: pressing `/` jumps straight into the department search box
  const searchInputRef = useRef(null)

  const [modalState, setModalState] = useState(null) // { mode: 'create' | 'edit', student }
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Global keyboard shortcuts: `/` focuses search, `n` opens Add modal, `Escape` closes modals
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'

      if (e.key === 'Escape') {
        setModalState(null)
        setDeleteTarget(null)
      } else if (e.key === '/' && !isTyping && !modalState && !deleteTarget) {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key.toLowerCase() === 'n' && !isTyping && !modalState && !deleteTarget) {
        e.preventDefault()
        setModalState({ mode: 'create', student: null })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalState, deleteTarget])

  const totalPages = Math.max(1, Math.ceil(totalStudents / limit))

  const stats = useMemo(() => {
    const enrolledCount = students.filter((s) => Number(s.enrolled) === 1).length
    const avgGpa =
      students.length > 0
        ? (students.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / students.length).toFixed(2)
        : '—'
    return { enrolledCount, avgGpa }
  }, [students])

  const handleOpenCreate = useCallback(() => {
    setModalState({ mode: 'create', student: null })
  }, [])

  const handleOpenEdit = useCallback((student) => {
    setModalState({ mode: 'edit', student })
  }, [])

  const handleOpenDelete = useCallback((student) => {
    setDeleteTarget(student)
  }, [])

  const handleResetFilters = useCallback(() => {
    startTransition(() => dispatch({ type: 'RESET_FILTERS' }))
    searchInputRef.current?.focus()
  }, [dispatch, startTransition])

  const isStale = isStaleFilter || isPending

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <h1>Student Portal</h1>
            <p className="subtitle">
              <span className={`dot ${apiStatus}`} aria-hidden="true" />
              <span>
                {apiStatus === 'online'
                  ? 'API Connected'
                  : apiStatus === 'error'
                    ? 'API Unreachable'
                    : 'Connecting…'}
              </span>
              <span>•</span>
              <a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
                Swagger Docs
              </a>
            </p>
          </div>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={loadStudents}>
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            + Add Student <kbd className="kbd kbd-primary">N</kbd>
          </button>
        </div>
      </header>

      <ApiInfoBar />

      <section className="stats" aria-label="Summary">
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{totalStudents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Enrolled (this page)</div>
          <div className="stat-value">{stats.enrolledCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg GPA (this page)</div>
          <div className="stat-value">{stats.avgGpa}</div>
        </div>
      </section>

      <main className="panel">
        <div className="controls">
          <div className="search-wrap">
            <input
              ref={searchInputRef}
              type="text"
              className="input search-input"
              placeholder="Filter by department (e.g. Data Science)…"
              value={departmentInput}
              onChange={(e) => dispatch({ type: 'SET_DEPARTMENT', payload: e.target.value })}
              aria-label="Filter by department"
            />
            <kbd className="kbd search-kbd" aria-hidden="true">
              /
            </kbd>
          </div>
          <select
            className="select"
            value={sortBy}
            onChange={(e) =>
              startTransition(() => dispatch({ type: 'SET_SORT_BY', payload: e.target.value }))
            }
            aria-label="Sort by"
          >
            <option value="">Sort: Default (ID)</option>
            <option value="gpa">Sort: GPA</option>
            <option value="age">Sort: Age</option>
            <option value="name">Sort: Name</option>
          </select>
          <select
            className="select"
            value={order}
            onChange={(e) =>
              startTransition(() => dispatch({ type: 'SET_ORDER', payload: e.target.value }))
            }
            disabled={!sortBy}
            aria-label="Sort order"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
          <select
            className="select"
            value={limit}
            onChange={(e) =>
              startTransition(() => dispatch({ type: 'SET_LIMIT', payload: Number(e.target.value) }))
            }
            aria-label="Rows per page"
          >
            <option value={2}>2 / page</option>
            <option value={5}>5 / page</option>
            <option value={10}>10 / page</option>
          </select>
          {(departmentInput || sortBy) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              Reset
            </button>
          )}
        </div>

        {error && <div className="alert">{error}</div>}

        {loading && students.length === 0 ? (
          <div className="state">
            <div className="spinner" />
            <h3>Loading students…</h3>
            {slowLoad && (
              <p>Your free Render backend may be waking up from sleep — this can take ~30 seconds.</p>
            )}
          </div>
        ) : students.length === 0 ? (
          <div className="state">
            <h3>No students found</h3>
            <p>
              {deferredDepartment
                ? `No records matched department "${deferredDepartment}".`
                : 'Your database is empty right now. Add your first student to get started.'}
            </p>
            {deferredDepartment ? (
              <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
                Clear filter
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
                + Add First Student
              </button>
            )}
          </div>
        ) : (
          <StudentTable
            students={students}
            isStale={isStale || loading}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
          />
        )}

        <div className="pagination">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> • {totalStudents} total
          </span>
          <div className="pagination-buttons">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1 || loading}
              onClick={() => startTransition(() => dispatch({ type: 'SET_PAGE', payload: page - 1 }))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages || loading}
              onClick={() => startTransition(() => dispatch({ type: 'SET_PAGE', payload: page + 1 }))}
            >
              Next
            </button>
          </div>
        </div>
      </main>

      {modalState && (
        <StudentModal
          mode={modalState.mode}
          initialStudent={modalState.student}
          onClose={() => setModalState(null)}
          onSaved={loadStudents}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          student={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={removeStudent}
        />
      )}
    </div>
  )
}
