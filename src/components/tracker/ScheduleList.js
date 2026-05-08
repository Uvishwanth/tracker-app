'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, parseISO, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns'
import { Plus, Calendar, Timer, List, Check, Filter } from 'lucide-react'
import BlockCard from './BlockCard'
import MindTrainingPanel from './MindTrainingPanel'
import SuddenTaskModal from './SuddenTaskModal'

const GROUP_ORDER = ['morning', 'work', 'break', 'flex', 'mind', 'evening']
const GROUP_LABELS = {
  morning: '🌅 Morning',
  work:    '💼 Work',
  break:   '🥗 Break',
  flex:    '🌀 Flex',
  mind:    '🧠 Mind',
  evening: '🌙 Evening',
}

export default function ScheduleList({ initialBlocks, todayString, month: initialMonth, year: initialYear, initialView = 'today' }) {
  const [view, setView]         = useState(initialView)
  const [curMonth, setCurMonth] = useState(initialMonth)
  const [curYear, setCurYear]   = useState(initialYear)
  const [activeDate, setActiveDate] = useState(todayString)
  
  const [logs, setLogs]         = useState({})   // { blockId: logObject }
  const [matrix, setMatrix]     = useState({})   // { dateStr: { blocks: {}, mind: {} } }
  const [techniques, setTechniques] = useState([]) // All active mind techniques
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter]     = useState('month')

  // Fetch Matrix data with Debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/logs/matrix?month=${curMonth}&year=${curYear}`)
        const data = await res.json()
        setMatrix(data.grouped || {})
        setTechniques(data.techniques || [])
      } catch (e) { console.error(e) }
      setLoading(false)
    }, 400)
    return () => clearTimeout(timer)
  }, [curMonth, curYear])

  // Separate effect for activeDate (Today view) to keep it instant
  useEffect(() => {
    const fetchToday = async () => {
      const res = await fetch(`/api/daily-log?date=${activeDate}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        const map = {}
        data.forEach((l) => { map[l.blockId] = l })
        setLogs(map)
      }
    }
    fetchToday()
  }, [activeDate])

  const handleToggle = useCallback(async (blockId, completed, date = activeDate) => {
    // Optimistic update
    const updateState = (prev) => {
      if (date === activeDate) {
        setLogs(prevLogs => ({ ...prevLogs, [blockId]: { ...prevLogs[blockId], blockId, completed } }))
      }
      const dayData = prev[date] || { blocks: {}, mind: {} }
      return {
        ...prev,
        [date]: {
          ...dayData,
          blocks: {
            ...dayData.blocks,
            [blockId]: { ...(dayData.blocks[blockId] || {}), completed }
          }
        }
      }
    }
    setMatrix(updateState)

    try {
      const res = await fetch('/api/daily-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, blockId, completed }),
      })
      const updated = await res.json()
      if (date === activeDate) setLogs(prev => ({ ...prev, [blockId]: updated }))
      setMatrix(prev => {
        const dayData = prev[date] || { blocks: {}, mind: {} }
        return {
          ...prev,
          [date]: { ...dayData, blocks: { ...dayData.blocks, [blockId]: updated } }
        }
      })
    } catch { /* revert */ }
  }, [activeDate])

  const handleMindUpdate = useCallback(async (techRaw, patch, date = activeDate) => {
    const technique = techRaw.toLowerCase().replace(/\s+/g, '_')
    
    if (patch.delete) {
      // Optimistic delete
      setMatrix(prev => {
        const dayData = prev[date] || { blocks: {}, mind: {} }
        const newMind = { ...dayData.mind }
        delete newMind[technique]
        return { ...prev, [date]: { ...dayData, mind: newMind } }
      })
      setTechniques(prev => prev.filter(t => t !== technique))

      await fetch('/api/mind', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technique }),
      })
      return
    }

    // Optimistic Update (Standard)
    setMatrix(prev => {
      const dayData = prev[date] || { blocks: {}, mind: {} }
      const existing = dayData.mind?.[technique] || { technique, done: false }
      return {
        ...prev,
        [date]: {
          ...dayData,
          mind: {
            ...dayData.mind,
            [technique]: { ...existing, ...patch }
          }
        }
      }
    })

    const res = await fetch('/api/mind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, technique, ...patch }),
    })
    const updated = await res.json()
    
    // Final sync
    setMatrix(prev => {
      const dayData = prev[date] || { blocks: {}, mind: {} }
      return {
        ...prev,
        [date]: {
          ...dayData,
          mind: { ...dayData.mind, [technique]: updated }
        }
      }
    })
    
    if (!techniques.includes(technique)) {
      setTechniques(prev => [...new Set([...prev, technique])])
    }
  }, [activeDate, techniques])

  const nextMonth = () => {
    if (curMonth === 11) { setCurMonth(0); setCurYear(y => y + 1) }
    else setCurMonth(m => m + 1)
  }

  const prevMonth = () => {
    if (curMonth === 0) { setCurMonth(11); setCurYear(y => y - 1) }
    else setCurMonth(m => m - 1)
  }

  const jumpToDate = (dateStr) => {
    setActiveDate(dateStr)
    setView('today')
  }

  const handleMindToggle = useCallback((technique, done, date) => {
    handleMindUpdate(technique, { done }, date)
  }, [handleMindUpdate])

  // Debounced task note save (Only for today)
  const saveTimer = useRef(null)
  const [savingStatus, setSavingStatus] = useState({}) // { blockId: 'saving' | 'saved' }

  const handleTaskNote = useCallback((blockId, taskNote, immediate = false) => {
    // 1. Update UI state immediately
    setLogs((prev) => ({ 
      ...prev, 
      [blockId]: { ...(prev[blockId] || {}), blockId, taskNote } 
    }))
    
    // 2. Clear existing timer
    if (saveTimer.current) clearTimeout(saveTimer.current)
    
    const save = async () => {
      setSavingStatus(prev => ({ ...prev, [blockId]: 'saving' }))
      try {
        await fetch('/api/daily-log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: activeDate, blockId, taskNote }),
        })
        setSavingStatus(prev => ({ ...prev, [blockId]: 'saved' }))
        setTimeout(() => {
          setSavingStatus(prev => ({ ...prev, [blockId]: null }))
        }, 2000)
      } catch (err) {
        setSavingStatus(prev => ({ ...prev, [blockId]: null }))
      }
    }

    // 3. Save immediately on blur, otherwise wait for pause in typing
    if (immediate) save() 
    else saveTimer.current = setTimeout(save, 1000)
  }, [activeDate])

  const handleFlexChoice = useCallback(async (blockId, flexChoice) => {
    setLogs((prev) => ({ ...prev, [blockId]: { ...prev[blockId], blockId, flexChoice } }))
    await fetch('/api/daily-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: activeDate, blockId, flexChoice }),
    })
  }, [activeDate])

  // Month days for Matrix
  const monthDays = useMemo(() => {
    const start = startOfMonth(new Date(curYear, curMonth))
    const end   = endOfMonth(start)
    return eachDayOfInterval({ start, end }).map(d => format(d, 'yyyy-MM-dd'))
  }, [curMonth, curYear])

  // Task History Audit with Status Calculation
  const historyTasks = useMemo(() => {
    const all = []
    const todayStr = format(new Date(), 'yyyy-MM-dd')
    
    Object.entries(matrix).forEach(([dateStr, dayData]) => {
      const isPast = dateStr < todayStr
      const isToday = dateStr === todayStr
      if (dateStr > todayStr) return // Hide future from history

      // From schedule blocks - ONLY WORK CATEGORY
      initialBlocks.filter(b => b.category === 'work').forEach(block => {
        const log = dayData.blocks?.[block.id]
        const done = log?.completed || false
        
        let status = 'pending'
        if (done) {
          status = 'completed'
        } else if (isPast) {
          // If no task note was written, it's not strictly "incomplete" (failed), it's just unassigned
          status = log?.taskNote ? 'incomplete' : 'no-task'
        } else if (isToday) {
          status = 'pending'
        }

        all.push({
          dateStr,
          label: block.label,
          note: log?.taskNote || '',
          status,
          type: 'block',
          order: block.order || 0
        })
      })
    })
    
    // Filtering
    let filtered = all
    if (filter === 'week') {
      const s = startOfWeek(new Date()); const e = endOfWeek(new Date())
      filtered = all.filter(t => isWithinInterval(parseISO(t.dateStr), { start: s, end: e }))
    }

    // Sort by date (newest first) then by order
    return filtered.sort((a,b) => {
      if (b.dateStr !== a.dateStr) return b.dateStr.localeCompare(a.dateStr)
      return a.order - b.order
    })
  }, [matrix, filter, initialBlocks, techniques])

  const grouped = useMemo(() => GROUP_ORDER.reduce((acc, cat) => {
    acc[cat] = initialBlocks.filter((b) => b.category === cat)
    return acc
  }, {}), [initialBlocks])

  const todayMindEntries = Object.values(matrix[activeDate]?.mind || {})
  
  const scheduleTotal = initialBlocks.filter((b) => b.category !== 'mind').length
  const scheduleDone  = initialBlocks.filter(b => b.category !== 'mind' && logs[b.id]?.completed).length
  
  // Count only defaults + custom goals as tasks. Fallback to 4 if not loaded.
  const mindTotal = Math.max(4, techniques.length)
  const mindDone  = todayMindEntries.filter(e => e.done).length

  const totalTasks = scheduleTotal + mindTotal
  const doneTasks  = scheduleDone + mindDone
  const pct        = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

  return (
    <>
      <div className="view-switcher-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div className="view-switcher">
          <button className={`view-tab ${view === 'today' ? 'active' : ''}`} onClick={() => setView('today')}>
            <Timer size={16} /> Today
          </button>
          <button className={`view-tab ${view === 'matrix' ? 'active' : ''}`} onClick={() => setView('matrix')}>
            <Calendar size={16} /> Monthly Matrix
          </button>
          <button className={`view-tab ${view === 'history' ? 'active' : ''}`} onClick={() => setView('history')}>
            <List size={16} /> History
          </button>
        </div>

        {view === 'matrix' && (
          <div className="matrix-nav" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--card-bg)', padding: '0.4rem 0.8rem', borderRadius: '10px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <button onClick={prevMonth} className="btn-nav" title="Previous Month">←</button>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, minWidth: '100px', textAlign: 'center' }}>
              {format(new Date(curYear, curMonth), 'MMM yyyy')}
            </span>
            <button onClick={nextMonth} className="btn-nav" title="Next Month">→</button>
            <button onClick={() => { setCurMonth(initialMonth); setCurYear(initialYear); setActiveDate(todayString); }} className="btn-today-reset" style={{ marginLeft: '0.5rem' }}>Today</button>
          </div>
        )}
      </div>

      {view === 'today' && (
        <div className="day-progress">
          <span className="day-progress-label">Today's progress</span>
          <div className="day-progress-bar">
            <div className="day-progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="day-progress-pct">{pct}%</span>
          <span className="day-progress-label" style={{ fontSize: '0.75rem' }}>{doneTasks}/{totalTasks} tasks</span>
        </div>
      )}

      <div className="view-content" style={{ animation: 'fadeIn 0.3s' }}>
        {view === 'today' ? (
          <>
            {GROUP_ORDER.filter((cat) => cat !== 'mind').map((cat) => {
              const catBlocks = grouped[cat]
              if (!catBlocks?.length) return null
              return (
                <div key={cat} className="schedule-group">
                  <div className="group-label">{GROUP_LABELS[cat]}</div>
                  {catBlocks.map((block) => (
                    <BlockCard
                      key={block.id}
                      block={block}
                      log={logs[block.id]}
                      savingStatus={savingStatus[block.id]}
                      onToggle={handleToggle}
                      onTaskNote={handleTaskNote}
                      onFlexChoice={handleFlexChoice}
                    />
                  ))}
                </div>
              )
            })}
            <MindTrainingPanel 
              todayString={activeDate} 
              entries={Object.values(matrix[activeDate]?.mind || {})}
              onUpdate={handleMindUpdate}
              loading={loading}
            />
          </>
        ) : view === 'matrix' ? (
          <div className="matrix-wrapper card animate-fadeIn">
            <div className="matrix-scroll">
              <table className="matrix-table">
                <thead>
                  <tr>
                    <th className="sticky-col">Day</th>
                    {initialBlocks.filter(b => b.category !== 'mind').map(b => (
                      <th key={b.id}>
                        <div className="header-label">{b.label.slice(0, 8)}</div>
                        <div className="header-time">{b.startTime}</div>
                      </th>
                    ))}
                    {techniques.map(tech => (
                      <th key={tech} className="tech-header">
                        <div className="header-label">{tech.replace(/_/g, ' ').slice(0, 8)}</div>
                        <div className="header-time">Mind</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {monthDays.map(dateStr => {
                    const isTodayDate = isToday(parseISO(dateStr))
                    const isActive = dateStr === activeDate
                    return (
                      <tr key={dateStr} className={`${isTodayDate ? 'row-today' : ''} ${isActive ? 'row-active' : ''}`}>
                        <td className="sticky-col date-clickable" onClick={() => jumpToDate(dateStr)} title="Jump to this date">
                          <span className="day-num">{format(parseISO(dateStr), 'dd')}</span>
                          <span className="day-name">{format(parseISO(dateStr), 'EEE')}</span>
                          {isActive && <div style={{ width: '4px', height: '4px', background: 'var(--primary)', borderRadius: '50%', margin: '0 auto' }} />}
                        </td>
                        {initialBlocks.filter(b => b.category !== 'mind').map(b => {
                          const log = matrix[dateStr]?.blocks?.[b.id]
                          const done = log?.completed || false
                          return (
                            <td key={b.id}>
                              <button className={`matrix-check ${done ? 'checked' : ''}`} onClick={() => handleToggle(b.id, !done, dateStr)}>
                                {done && <Check size={10} strokeWidth={4} />}
                              </button>
                            </td>
                          )
                        })}
                        {techniques.map(tech => {
                          const mLog = matrix[dateStr]?.mind?.[tech]
                          const mDone = mLog?.done || false
                          return (
                            <td key={tech}>
                              <button className={`matrix-check mind ${mDone ? 'checked' : ''}`} onClick={() => handleMindToggle(tech, !mDone, dateStr)}>
                                {mDone ? (
                                  <div className="matrix-mind-done">
                                    <Check size={10} strokeWidth={4} />
                                    {mLog?.duration && <span className="matrix-dur">{mLog.duration}m</span>}
                                  </div>
                                ) : (
                                  mLog?.duration ? <span className="matrix-dur-only">{mLog.duration}m</span> : null
                                )}
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="history-wrapper">
            <div className="filter-bar">
              <button className={`filter-btn ${filter === 'month' ? 'active' : ''}`} onClick={() => setFilter('month')}>Month</button>
              <button className={`filter-btn ${filter === 'week' ? 'active' : ''}`} onClick={() => setFilter('week')}>Week</button>
            </div>
            <div className="task-history-list">
              {historyTasks.map((t, i) => (
                <div key={i} className="history-item card">
                  <div className="history-date">
                    <span className="h-month">{format(parseISO(t.dateStr), 'MMM')}</span>
                    <span className="h-day">{format(parseISO(t.dateStr), 'dd')}</span>
                  </div>
                  <div className="history-info">
                    <div className="history-top">
                      <div className="history-block">{t.label}</div>
                      <div className={`status-badge ${t.status}`}>
                        {t.status === 'completed' && <Check size={10} />}
                        {t.status}
                      </div>
                    </div>
                    {t.note && <div className="history-text">{t.note}</div>}
                  </div>
                </div>
              ))}
              {historyTasks.length === 0 && <div className="empty-state">No tasks recorded yet.</div>}
            </div>
          </div>
        )}
      </div>

      <button id="btn-quick-task" className="fab" onClick={() => setShowModal(true)}>
        <Plus size={18} /> Quick Task
      </button>

      {showModal && (
        <SuddenTaskModal
          blocks={initialBlocks.filter((b) => b.category !== 'mind')}
          onSave={async (task) => {
            await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...task, date: todayString }) })
            window.location.reload()
          }}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  )
}
