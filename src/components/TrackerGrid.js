'use client'

import { useState, useEffect, useMemo } from 'react'
import { format, isToday, startOfWeek, endOfWeek, isWithinInterval, parseISO } from 'date-fns'
import { Check, Filter, Calendar, List } from 'lucide-react'

export default function TrackerGrid({ initialDays, blocks, month, year }) {
  const [matrix, setMatrix] = useState({}) // { dateStr: { blockId: log } }
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('matrix') // 'matrix' | 'history'
  const [filter, setFilter] = useState('month') // 'week' | 'month'

  useEffect(() => {
    fetch(`/api/logs/matrix?month=${month}&year=${year}`)
      .then(r => r.json())
      .then(d => setMatrix(d))
      .finally(() => setLoading(false))
  }, [month, year])

  const toggleCell = async (dateStr, blockId, currentStatus) => {
    const newStatus = !currentStatus
    
    // Optimistic
    setMatrix(prev => ({
      ...prev,
      [dateStr]: {
        ...(prev[dateStr] || {}),
        [blockId]: { ...(prev[dateStr]?.[blockId] || {}), completed: newStatus }
      }
    }))

    await fetch('/api/daily-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr, blockId, completed: newStatus }),
    })
  }

  // Filter tasks for history view
  const tasks = useMemo(() => {
    const all = []
    Object.entries(matrix).forEach(([dateStr, dayLogs]) => {
      Object.values(dayLogs).forEach(log => {
        if (log.taskNote) {
          all.push({ ...log, dateStr })
        }
      })
    })

    if (filter === 'week') {
      const start = startOfWeek(new Date())
      const end   = endOfWeek(new Date())
      return all.filter(t => isWithinInterval(parseISO(t.dateStr), { start, end }))
    }
    return all.sort((a,b) => b.dateStr.localeCompare(a.dateStr))
  }, [matrix, filter])

  return (
    <div className="tracker-overhaul">
      {/* Navigation */}
      <div className="view-nav">
        <button className={`view-btn ${view === 'matrix' ? 'active' : ''}`} onClick={() => setView('matrix')}>
          <Calendar size={16} /> Monthly Matrix
        </button>
        <button className={`view-btn ${view === 'history' ? 'active' : ''}`} onClick={() => setView('history')}>
          <List size={16} /> Task History
        </button>
      </div>

      {view === 'matrix' ? (
        <div className="matrix-container">
          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th className="sticky-col">Day</th>
                  {blocks.map(b => (
                    <th key={b.id} title={b.label}>
                      <div className="header-label">{b.label.slice(0, 8)}..</div>
                      <div className="header-time">{b.startTime}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {initialDays.map(day => (
                  <tr key={day.dateString} className={isToday(parseISO(day.dateString)) ? 'row-today' : ''}>
                    <td className="sticky-col">
                      <span className="day-num">{format(parseISO(day.dateString), 'dd')}</span>
                      <span className="day-name">{format(parseISO(day.dateString), 'EEE')}</span>
                    </td>
                    {blocks.map(b => {
                      const log = matrix[day.dateString]?.[b.id]
                      const isDone = log?.completed || false
                      return (
                        <td key={b.id} className="matrix-cell">
                          <button 
                            className={`matrix-check ${isDone ? 'checked' : ''}`}
                            onClick={() => toggleCell(day.dateString, b.id, isDone)}
                          >
                            {isDone && <Check size={10} strokeWidth={4} />}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="history-view">
          <div className="filter-bar">
            <span className="filter-label"><Filter size={14} /> Filter:</span>
            <button className={`filter-btn ${filter === 'week' ? 'active' : ''}`} onClick={() => setFilter('week')}>This Week</button>
            <button className={`filter-btn ${filter === 'month' ? 'active' : ''}`} onClick={() => setFilter('month')}>This Month</button>
          </div>
          
          <div className="task-list">
            {tasks.length === 0 ? (
              <div className="empty-state">No tasks recorded for this period.</div>
            ) : (
              tasks.map((task, i) => (
                <div key={i} className="task-item">
                  <div className="task-date">{format(parseISO(task.dateStr), 'MMM dd, EEE')}</div>
                  <div className="task-content">
                    <div className="task-block-info">
                      <span className="task-block-label">{blocks.find(b => b.id === task.blockId)?.label}</span>
                      <span className="task-time">{blocks.find(b => b.id === task.blockId)?.startTime}</span>
                    </div>
                    <div className="task-text">{task.taskNote}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        .tracker-overhaul { margin-top: 1rem; }
        .view-nav { display: flex; gap: 1rem; margin-bottom: 1.5rem; }
        .view-btn {
          display: flex; align-items: center; gap: 0.5rem;
          background: rgba(255,255,255,0.03); border: 1px solid var(--border);
          color: var(--subtle); padding: 0.6rem 1.2rem; border-radius: 8px;
          cursor: pointer; transition: all 0.2s; font-weight: 600; font-size: 0.9rem;
        }
        .view-btn.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        
        .matrix-container { 
          background: var(--bg-card); border: 1px solid var(--border); 
          border-radius: 12px; overflow: hidden;
        }
        .matrix-scroll { overflow-x: auto; }
        .matrix-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .matrix-table th, .matrix-table td { 
          padding: 0.75rem; border: 1px solid var(--border); text-align: center; 
          min-width: 80px;
        }
        .sticky-col { 
          position: sticky; left: 0; background: var(--bg-card); z-index: 10; 
          min-width: 60px !important; width: 60px;
        }
        .header-label { font-size: 0.65rem; color: var(--text); font-weight: 700; text-transform: uppercase; }
        .header-time { font-size: 0.6rem; color: var(--muted); }
        .day-num { display: block; font-size: 0.9rem; font-weight: 800; }
        .day-name { font-size: 0.6rem; color: var(--muted); text-transform: uppercase; }
        
        .matrix-cell { position: relative; padding: 0 !important; }
        .matrix-check {
          width: 100%; height: 40px; background: transparent; border: none;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          transition: background 0.15s;
        }
        .matrix-check:hover { background: rgba(255,255,255,0.05); }
        .matrix-check.checked { background: rgba(16,185,129,0.15); color: var(--success); }
        .row-today { background: rgba(99,102,241,0.05); }
        .row-today .sticky-col { background: #1e1e2e; color: var(--primary-lt); }

        .filter-bar { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; }
        .filter-label { font-size: 0.85rem; color: var(--muted); display: flex; align-items: center; gap: 0.3rem; }
        .filter-btn {
          background: transparent; border: 1px solid var(--border); color: var(--subtle);
          padding: 0.4rem 1rem; border-radius: 20px; font-size: 0.85rem; cursor: pointer;
        }
        .filter-btn.active { background: var(--border); color: var(--text); border-color: var(--subtle); }

        .task-list { display: flex; flex-direction: column; gap: 1rem; }
        .task-item { 
          display: flex; gap: 1.5rem; background: var(--bg-card); 
          padding: 1.25rem; border-radius: 12px; border: 1px solid var(--border);
        }
        .task-date { min-width: 100px; font-size: 0.85rem; color: var(--muted); font-weight: 600; }
        .task-content { flex: 1; }
        .task-block-info { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; }
        .task-block-label { font-size: 0.7rem; font-weight: 700; color: var(--primary-lt); text-transform: uppercase; }
        .task-time { font-size: 0.65rem; color: var(--muted); }
        .task-text { font-size: 0.95rem; color: var(--text); line-height: 1.5; }
      `}</style>
    </div>
  )
}
