import { Component, Suspense, use } from 'react'
import { API_URL, getOpenApiSpecPromise } from '../api.js'

class SpecErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <span className="spec-meta">Schema unavailable</span>
    }
    return this.props.children
  }
}

// React 19 `use(promise)` suspends rendering until the OpenAPI spec promise resolves
function SpecSummary({ specPromise }) {
  const spec = use(specPromise)
  const routeCount = Object.keys(spec.paths || {}).length
  return (
    <span className="spec-meta">
      {spec.info?.title || 'FastAPI'} v{spec.info?.version || '0.1'} • {routeCount} endpoints live
    </span>
  )
}

export function ApiInfoBar() {
  const specPromise = getOpenApiSpecPromise()

  return (
    <div className="api-info-bar">
      <div className="api-info-left">
        <span className="badge-hook">use() + Suspense</span>
        <SpecErrorBoundary>
          <Suspense fallback={<span className="spec-meta">Loading OpenAPI schema…</span>}>
            <SpecSummary specPromise={specPromise} />
          </Suspense>
        </SpecErrorBoundary>
      </div>
      <a className="spec-link" href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
        Open Swagger →
      </a>
    </div>
  )
}
