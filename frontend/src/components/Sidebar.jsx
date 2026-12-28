import { API_URL } from '../api.js'
import { useTheme } from '../context/ThemeContext.jsx'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: OverviewIcon },
  { id: 'directory', label: 'Students', icon: UsersIcon },
  { id: 'analytics', label: 'Analytics', icon: ChartIcon },
]

export function Sidebar({
  activeTab,
  onSelectTab,
  totalStudents,
  apiStatus,
  mobileOpen,
  onClose,
  collapsed,
  onToggleCollapse,
}) {
  const { theme, toggleTheme } = useTheme()

  return (
    <>
      {mobileOpen && <div className="sidebar-scrim" onClick={onClose} />}
      <aside
        className={`sidebar ${mobileOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}
        aria-label="Main navigation"
      >
        <div className="sidebar-brand">
          <div className="brand-mark" title="ScholarDesk">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M22 10L12 5 2 10l10 5 10-5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          {!collapsed && (
            <div className="brand-text">
              <span className="brand-name">ScholarDesk</span>
              <span className="brand-tier">Enterprise Portal</span>
            </div>
          )}
          <button
            type="button"
            className="collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        <div className="nav-section">
          {!collapsed && <div className="nav-label">Workspace</div>}
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              title={collapsed ? label : undefined}
              onClick={() => {
                onSelectTab(id)
                onClose()
              }}
            >
              <Icon />
              {!collapsed && <span>{label}</span>}
              {!collapsed && id === 'directory' && <span className="nav-badge">{totalStudents}</span>}
            </button>
          ))}
        </div>

        <div className="nav-section">
          {!collapsed && <div className="nav-label">Developer</div>}
          <a
            className="nav-item"
            href={`${API_URL}/docs`}
            target="_blank"
            rel="noreferrer"
            title={collapsed ? 'Swagger API Docs' : undefined}
          >
            <CodeIcon />
            {!collapsed && <span>Swagger API Docs</span>}
            {!collapsed && <span className="nav-ext">↗</span>}
          </a>
          <a
            className="nav-item"
            href="https://github.com/Priyojit02/fastapi_project"
            target="_blank"
            rel="noreferrer"
            title={collapsed ? 'GitHub Repo' : undefined}
          >
            <RepoIcon />
            {!collapsed && <span>GitHub Repo</span>}
            {!collapsed && <span className="nav-ext">↗</span>}
          </a>
        </div>

        <div className="sidebar-footer">
          {!collapsed ? (
            <div className="status-card">
              <div className="status-row">
                <span className={`dot ${apiStatus}`} aria-hidden="true" />
                <span className="status-text">
                  {apiStatus === 'online'
                    ? 'API Operational'
                    : apiStatus === 'error'
                      ? 'API Offline'
                      : 'Connecting…'}
                </span>
              </div>
              <div className="status-sub">FastAPI • PostgreSQL 18</div>
            </div>
          ) : (
            <div
              className="status-dot-only"
              title={apiStatus === 'online' ? 'API Operational' : 'API Status'}
            >
              <span className={`dot ${apiStatus}`} aria-hidden="true" />
            </div>
          )}

          <button
            type="button"
            className="theme-switch"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Day Mode (D)' : 'Switch to Night Mode (D)'}
          >
            <span className="theme-switch-left">
              {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
              {!collapsed && <span>{theme === 'dark' ? 'Night Mode' : 'Day Mode'}</span>}
            </span>
            {!collapsed && (
              <span className={`toggle-pill ${theme === 'dark' ? 'on' : ''}`}>
                <span className="toggle-thumb" />
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}

function OverviewIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  )
}

function UsersIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function ChartIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M3 3v18h18" />
      <path d="M7 14l4-4 4 4 5-6" />
    </svg>
  )
}

function CodeIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}

function RepoIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

export function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

export function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}
