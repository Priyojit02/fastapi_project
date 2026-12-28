import { useMemo } from 'react'
import { getGrade } from '../api.js'

export function AnalyticsView({ students, totalStudents }) {
  const breakdown = useMemo(() => {
    const deptCounts = new Map()
    const gradeCounts = { 'A+': 0, A: 0, B: 0, F: 0 }
    let enrolled = 0
    let gpaSum = 0

    for (const s of students) {
      const dept = (s.department || 'Unassigned').trim().toLowerCase()
      deptCounts.set(dept, (deptCounts.get(dept) || 0) + 1)
      const g = s.grade || getGrade(s.gpa)
      if (gradeCounts[g] !== undefined) gradeCounts[g] += 1
      if (Number(s.enrolled) === 1) enrolled += 1
      gpaSum += Number(s.gpa || 0)
    }

    const departments = [...deptCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        pct: students.length ? Math.round((count / students.length) * 100) : 0,
      }))

    const maxDept = departments[0]?.count || 1
    const avgGpa = students.length ? (gpaSum / students.length).toFixed(2) : '0.00'
    const activeRate = students.length ? Math.round((enrolled / students.length) * 100) : 0

    return { departments, maxDept, gradeCounts, avgGpa, activeRate, enrolled }
  }, [students])

  return (
    <section className="analytics-grid" aria-label="Analytics">
      <div className="panel chart-card">
        <div className="card-head">
          <div>
            <h3>Department Distribution</h3>
            <p>Based on {students.length} loaded record{students.length === 1 ? '' : 's'} ({totalStudents} total)</p>
          </div>
        </div>
        {breakdown.departments.length === 0 ? (
          <div className="chart-empty">Add students to visualize department breakdown.</div>
        ) : (
          <div className="bar-list">
            {breakdown.departments.map((d) => (
              <div key={d.name} className="bar-row">
                <div className="bar-meta">
                  <span className="capitalize">{d.name}</span>
                  <span>
                    {d.count} ({d.pct}%)
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.max(8, (d.count / breakdown.maxDept) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel chart-card">
        <div className="card-head">
          <div>
            <h3>Grade Breakdown</h3>
            <p>Computed from GPA thresholds (A+ ≥ 3.85, A ≥ 3.8, B ≥ 3.5)</p>
          </div>
        </div>
        <div className="grade-stats">
          {Object.entries(breakdown.gradeCounts).map(([grade, count]) => {
            const pct = students.length ? Math.round((count / students.length) * 100) : 0
            return (
              <div key={grade} className="grade-stat-tile">
                <span className={`grade-badge grade-${grade === 'A+' ? 'Aplus' : grade}`}>
                  {grade}
                </span>
                <div className="grade-stat-num">{count}</div>
                <div className="grade-stat-pct">{pct}% of loaded</div>
              </div>
            )
          })}
        </div>

        <div className="summary-strip">
          <div>
            <span className="strip-label">Avg GPA</span>
            <strong>{breakdown.avgGpa}</strong>
          </div>
          <div>
            <span className="strip-label">Retention</span>
            <strong>{breakdown.activeRate}%</strong>
          </div>
          <div>
            <span className="strip-label">Active</span>
            <strong>
              {breakdown.enrolled}/{students.length}
            </strong>
          </div>
        </div>
      </div>
    </section>
  )
}
