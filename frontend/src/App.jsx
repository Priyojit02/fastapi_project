import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getGrade } from './api.js'
import { AnalyticsView } from './components/AnalyticsView.jsx'
import { DeleteModal } from './components/DeleteModal.jsx'
import { MoonIcon, Sidebar, SunIcon } from './components/Sidebar.jsx'
import { StudentDrawer } from './components/StudentDrawer.jsx'
import { StudentModal } from './components/StudentModal.jsx'
import { StudentTable } from './components/StudentTable.jsx'
import { useTheme } from './context/ThemeContext.jsx'
import { useToast } from './context/ToastContext.jsx'
import { useStudents } from './hooks/useStudents.js'

function exportStudentsCsv(students) {
  const headers = ['student_id', 'id', 'name', 'email', 'department', 'age', 'gpa', 'grade', 'enrolled']
  const rows = students.map((s) =>
    headers
      .map((h) => {
        const raw = h === 'grade' ? s.grade || getGrade(s.gpa) : s[h] ?? ''
        return `"${String(raw).replaceAll('"', '""')}"`
      })
      .join(','),
  )
  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'students-export.csv'
  link.click()
  URL.revokeObjectURL(url)
}

const TAB_TITLES = {
  overview: { title: 'Executive Overview', subtitle: 'Real-time academic metrics and student directory' },
  directory: { title: 'Student Directory', subtitle: 'Create, filter, sort, paginate, and inspect records' },
  analytics: { title: 'Analytics & Insights', subtitle: 'Department distribution and grade performance' },
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { showToast } = useToast()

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

  // useState for UI view controls
  const [activeTab, setActiveTab] = useState('overview')
  const [viewMode, setViewMode] = useState('table') // 'table' | 'grid'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => window.localStorage.getItem('scholardesk-sidebar-collapsed') === '1',
  )
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [modalState, setModalState] = useState(null) // { mode: 'create' | 'edit', student }
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    window.localStorage.setItem('scholardesk-sidebar-collapsed', sidebarCollapsed ? '1' : '0')
  }, [sidebarCollapsed])

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => !prev)
  }, [])

  const handleMenuButtonClick = useCallback(() => {
    if (window.matchMedia('(max-width: 820px)').matches) {
      setMobileMenuOpen((prev) => !prev)
    } else {
      toggleSidebarCollapse()
    }
  }, [toggleSidebarCollapse])

  // useRef for DOM focus shortcut (`/`)
  const searchInputRef = useRef(null)

  // Global keyboard shortcuts: `/` search, `n` new student, `d` toggle dark mode, `Esc` close
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'

      if (e.key === 'Escape') {
        setModalState(null)
        setDeleteTarget(null)
        setSelectedStudent(null)
        setMobileMenuOpen(false)
      } else if (isTyping || modalState || deleteTarget) {
        return
      } else if (e.key === '/') {
        e.preventDefault()
        if (activeTab === 'analytics') setActiveTab('directory')
        setTimeout(() => searchInputRef.current?.focus(), 0)
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        setModalState({ mode: 'create', student: null })
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault()
        toggleTheme()
      } else if (e.key === '[') {
        e.preventDefault()
        toggleSidebarCollapse()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeTab, modalState, deleteTarget, toggleTheme, toggleSidebarCollapse])

  const totalPages = Math.max(1, Math.ceil(totalStudents / limit))

  const stats = useMemo(() => {
    const enrolledCount = students.filter((s) => Number(s.enrolled) === 1).length
    const activeRate = students.length ? Math.round((enrolledCount / students.length) * 100) : 0
    const avgGpa =
      students.length > 0
        ? (students.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / students.length).toFixed(2)
        : '—'
    const topPerformers = students.filter((s) => Number(s.gpa) >= 3.85).length
    return { enrolledCount, activeRate, avgGpa, topPerformers }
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

  const handleExport = () => {
    if (!students.length) {
      showToast('No records to export', 'error')
      return
    }
    exportStudentsCsv(students)
    showToast(`Exported ${students.length} student record${students.length === 1 ? '' : 's'} to CSV`)
  }

  const isStale = isStaleFilter || isPending
  const headerMeta = TAB_TITLES[activeTab]

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        totalStudents={totalStudents}
        apiStatus={apiStatus}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn"
              onClick={handleMenuButtonClick}
              title={sidebarCollapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
              aria-label="Toggle sidebar"
              aria-expanded={!sidebarCollapsed}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div>
              <div className="breadcrumb">
                <span>ScholarDesk</span>
                <span>/</span>
                <span className="breadcrumb-current">{headerMeta.title}</span>
              </div>
              <p className="topbar-sub">{headerMeta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'day' : 'night'} mode (shortcut: D)`}
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-hide-sm"
              onClick={handleExport}
            >
              Export CSV
            </button>
            <button type="button" className="btn btn-secondary" onClick={loadStudents}>
              Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
              + Add Student
            </button>
          </div>
        </header>

        <div className="content">
          <section className="kpi-grid" aria-label="Key metrics">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Total Students</span>
                <span className="kpi-chip chip-indigo">Database</span>
              </div>
              <div className="kpi-value">{totalStudents}</div>
              <div className="kpi-foot">Live PostgreSQL 18 records</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Active Enrollment</span>
                <span className="kpi-chip chip-emerald">{stats.activeRate}%</span>
              </div>
              <div className="kpi-value">{stats.enrolledCount}</div>
              <div className="kpi-foot">Enrolled on current page</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Average GPA</span>
                <span className="kpi-chip chip-sky">/ 4.00</span>
              </div>
              <div className="kpi-value">{stats.avgGpa}</div>
              <div className="kpi-foot">Across displayed students</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Honor Roll (A+)</span>
                <span className="kpi-chip chip-amber">≥ 3.85</span>
              </div>
              <div className="kpi-value">{stats.topPerformers}</div>
              <div className="kpi-foot">Top performers on page</div>
            </div>
          </section>

          {(activeTab === 'overview' || activeTab === 'analytics') && (
            <AnalyticsView students={students} totalStudents={totalStudents} />
          )}

          {(activeTab === 'overview' || activeTab === 'directory') && (
            <section className="panel" aria-label="Students directory">
              <div className="controls">
                <div className="search-wrap">
                  <svg
                    className="search-icon"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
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
                    startTransition(() =>
                      dispatch({ type: 'SET_LIMIT', payload: Number(e.target.value) }),
                    )
                  }
                  aria-label="Rows per page"
                >
                  <option value={2}>2 / page</option>
                  <option value={5}>5 / page</option>
                  <option value={10}>10 / page</option>
                  <option value={25}>25 / page</option>
                </select>

                <div className="segmented" role="group" aria-label="View mode">
                  <button
                    type="button"
                    className={`seg-btn ${viewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setViewMode('table')}
                    title="Table view"
                  >
                    Table
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${viewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setViewMode('grid')}
                    title="Card grid view"
                  >
                    Cards
                  </button>
                </div>

                {(departmentInput || sortBy) && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleResetFilters}
                  >
                    Reset
                  </button>
                )}
              </div>

              {error && <div className="alert">{error}</div>}

              {loading && students.length === 0 ? (
                <div className="skeleton-wrap">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="skeleton-row" />
                  ))}
                  {slowLoad && (
                    <p className="slow-note">
                      Waking up your free Render backend — this usually takes ~30 seconds.
                    </p>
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
                  viewMode={viewMode}
                  isStale={isStale || loading}
                  onSelect={setSelectedStudent}
                  onEdit={handleOpenEdit}
                  onDelete={handleOpenDelete}
                />
              )}

              <div className="pagination">
                <span>
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> •{' '}
                  <strong>{totalStudents}</strong> total • Shortcuts: <kbd className="kbd">/</kbd>{' '}
                  search, <kbd className="kbd">N</kbd> new, <kbd className="kbd">D</kbd> theme
                </span>
                <div className="pagination-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1 || loading}
                    onClick={() =>
                      startTransition(() => dispatch({ type: 'SET_PAGE', payload: page - 1 }))
                    }
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= totalPages || loading}
                    onClick={() =>
                      startTransition(() => dispatch({ type: 'SET_PAGE', payload: page + 1 }))
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {selectedStudent && (
        <StudentDrawer
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
        />
      )}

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
