'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import StatCard from '@/components/dashboard/StatCard'
import PageAnimate from '@/components/PageAnimate'
import { Flame, Target, Zap, Activity, AlertCircle, Check, ChevronLeft, ChevronRight, Plus, ClipboardList, ShieldAlert, X, Trash2 } from 'lucide-react'
import { format, addDays, subDays, parseISO } from 'date-fns'

// Dynamic imports — no SSR for recharts
const WeeklyBarChart = dynamic(() => import('@/components/dashboard/WeeklyBarChart'), { ssr: false, loading: () => <ChartSkeleton /> })
const CategoryDonut = dynamic(() => import('@/components/dashboard/CategoryDonut'), { ssr: false, loading: () => <ChartSkeleton /> })
const StreakLine = dynamic(() => import('@/components/dashboard/StreakLine'), { ssr: false, loading: () => <ChartSkeleton /> })

function ChartSkeleton() {
  return <div style={{ height: 180, background: 'rgba(255,255,255,0.03)', borderRadius: 8, animation: 'pulse 1.5s ease infinite' }} />
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  
  // Habits & Disciplinary state
  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const [dashboardDate, setDashboardDate] = useState(todayStr)
  const [habits, setHabits] = useState([])
  const [habitsLoading, setHabitsLoading] = useState(true)
  const [hoveredHabitId, setHoveredHabitId] = useState(null)
  
  // New habit form state
  const [showAddHabitForm, setShowAddHabitForm] = useState(false)
  const [newHabitName, setNewHabitName] = useState('')
  const [newHabitType, setNewHabitType] = useState('habit') // habit | disciplinary

  const handleDeleteHabit = async (habitId) => {
    if (confirm('Are you sure you want to delete this habit definition? This will clear all logged history.')) {
      await fetch(`/api/habits?id=${habitId}`, { method: 'DELETE' })
      fetchHabits(dashboardDate)
    }
  }

  const fetchDashboardData = () => {
    setLoading(true)
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false))
  }

  const fetchHabits = async (dateStr) => {
    setHabitsLoading(true)
    try {
      const res = await fetch(`/api/habits?date=${dateStr}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setHabits(data)
      }
    } catch (e) {
      console.error('Error fetching habits:', e)
    }
    setHabitsLoading(false)
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  useEffect(() => {
    fetchHabits(dashboardDate)
  }, [dashboardDate])

  const handlePrevDay = () => {
    const prev = format(subDays(parseISO(dashboardDate), 1), 'yyyy-MM-dd')
    setDashboardDate(prev)
  }

  const handleNextDay = () => {
    const next = format(addDays(parseISO(dashboardDate), 1), 'yyyy-MM-dd')
    setDashboardDate(next)
  }

  const handleToggleHabit = async (habitId, currentStatus) => {
    // Optimistic UI update
    setHabits(prev => prev.map(h => h.id === habitId ? { ...h, completed: !currentStatus } : h))

    await fetch('/api/habits/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: dashboardDate,
        habitId,
        completed: !currentStatus
      })
    })

    fetchHabits(dashboardDate)
  }

  const handleCreateHabit = async (e) => {
    e.preventDefault()
    if (!newHabitName.trim()) return

    const res = await fetch('/api/habits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newHabitName.trim(),
        type: newHabitType
      })
    })

    if (res.ok) {
      setNewHabitName('')
      setShowAddHabitForm(false)
      fetchHabits(dashboardDate)
    }
  }

  const handleCompletePending = async (taskId) => {
    // Optimistic UI update
    setData(prev => {
      if (!prev) return prev
      return {
        ...prev,
        pendingTasks: prev.pendingTasks.filter(t => t.id !== taskId)
      }
    })

    const res = await fetch(`/api/tracker/slots/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    })
    
    if (res.ok) {
      fetchDashboardData()
    }
  }

  const s = data?.stats || {}
  const pending = data?.pendingTasks || []

  // Split habits & disciplinary
  const positiveHabits = habits.filter(h => h.type === 'habit')
  const disciplinaryRules = habits.filter(h => h.type === 'disciplinary')

  return (
    <PageAnimate>
      <main className="page">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Your performance at a glance — see where to improve</p>
        </div>

        {/* Stat Cards */}
        <div className="stat-grid">
          <StatCard
            label="Today's Completion"
            value={loading ? null : `${s.todayPercent ?? 0}%`}
            sub="of scheduled slots done"
            accent="var(--primary)"
            icon={Target}
          />
          <StatCard
            label="Week Average"
            value={loading ? null : `${s.weekAvg ?? 0}%`}
            sub="last 7 days"
            accent="var(--success)"
            icon={Activity}
          />
          <StatCard
            label="Current Streak"
            value={loading ? null : `${s.currentStreak ?? 0} days`}
            sub="consecutive days with ≥50%"
            accent="var(--warning)"
            icon={Flame}
          />
          <StatCard
            label="Productive Hours"
            value={loading ? null : `${s.todayProd?.completedHrs ?? 0} / ${s.todayProd?.scheduledHrs ?? 0} hrs`}
            sub="completed vs scheduled today"
            accent="#06b6d4"
            icon={Zap}
          />
        </div>

        {/* Dynamic Habits & Disciplinary Checklist Card */}
        <div className="card card-p" style={{ marginBottom: '1.5rem', borderLeft: '4px solid var(--primary-lt)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ClipboardList size={18} style={{ color: 'var(--primary-lt)' }} />
              <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                Habits & Discipline Tracker
              </h2>
            </div>

            {/* Date Navigator & Add Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-2)', borderRadius: '8px', border: '1px solid var(--border)', padding: '2px' }}>
                <button onClick={handlePrevDay} style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', padding: '0.2rem 0.4rem', display: 'flex', alignItems: 'center' }} title="Previous Day">
                  <ChevronLeft size={14} />
                </button>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0 0.5rem', minWidth: '95px', textAlign: 'center' }}>
                  {format(parseISO(dashboardDate), 'EEE, MMM d')}
                </span>
                <button onClick={handleNextDay} style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', padding: '0.2rem 0.4rem', display: 'flex', alignItems: 'center' }} title="Next Day">
                  <ChevronRight size={14} />
                </button>
              </div>

              <button
                onClick={() => setShowAddHabitForm(!showAddHabitForm)}
                className="btn-today-reset"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', height: '28px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
              >
                <Plus size={12} /> New Habit
              </button>
            </div>
          </div>

          {/* New Habit Inline Form */}
          {showAddHabitForm && (
            <form onSubmit={handleCreateHabit} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', background: 'var(--bg-2)', padding: '0.75rem 1rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)', marginBottom: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
              <input
                type="text"
                placeholder="E.g., No Sugar, Sleep 8h..."
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                style={{
                  flex: 2,
                  minWidth: '180px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  color: 'var(--text)',
                  padding: '0.35rem 0.6rem',
                  fontSize: '0.8rem',
                  outline: 'none'
                }}
                required
              />
              <select
                value={newHabitType}
                onChange={(e) => setNewHabitType(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: '120px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  color: 'var(--text)',
                  padding: '0.35rem 0.5rem',
                  fontSize: '0.8rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="habit" style={{ background: 'var(--bg-2)' }}>Daily Habit</option>
                <option value="disciplinary" style={{ background: 'var(--bg-2)' }}>Disciplinary Rule</option>
              </select>
              <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto' }}>
                <button type="submit" className="btn-today-reset" style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem' }}>Save</button>
                <button type="button" onClick={() => setShowAddHabitForm(false)} className="btn-ghost" style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Cancel</button>
              </div>
            </form>
          )}

          {habitsLoading && habits.length === 0 ? (
            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Loading tracking checkoff…</div>
          ) : habits.length === 0 ? (
            <div style={{ color: 'var(--muted)', fontSize: '0.85rem', fontStyle: 'italic' }}>
              No habits set. Click "New Habit" to start logging!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', flexWrap: 'wrap' }} className="charts-grid">
              {/* Habits checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.3rem', borderBottom: '1px solid rgba(16,185,129,0.1)', paddingBottom: '0.3rem', margin: 0 }}>
                  <Check size={14} /> Positive Habits
                </h3>
                {positiveHabits.length === 0 ? (
                  <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontStyle: 'italic' }}>No positive habits defined.</span>
                ) : (
                  positiveHabits.map(h => (
                    <div
                      key={h.id}
                      onMouseEnter={() => setHoveredHabitId(h.id)}
                      onMouseLeave={() => setHoveredHabitId(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '6px',
                        background: 'rgba(255,255,255,0.01)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: 'var(--text)', cursor: 'pointer', flex: 1, margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={h.completed}
                          onChange={() => handleToggleHabit(h.id, h.completed)}
                          style={{ accentColor: 'var(--success)', cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                        <span style={{ textDecoration: h.completed ? 'line-through' : 'none', color: h.completed ? 'var(--muted)' : 'var(--text)' }}>
                          {h.name}
                        </span>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {h.streak > 0 && (
                          <span style={{ fontSize: '0.65rem', color: 'var(--warning)', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '1px 4px', borderRadius: '4px', fontWeight: 'bold' }}>
                            🔥 {h.streak}d
                          </span>
                        )}
                        {hoveredHabitId === h.id && (
                          <button
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              handleDeleteHabit(h.id)
                            }}
                            style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px' }}
                            title="Delete habit"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Disciplinary checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.3rem', borderBottom: '1px solid rgba(239,68,68,0.1)', paddingBottom: '0.3rem', margin: 0 }}>
                  <ShieldAlert size={14} /> Disciplinary Restraints
                </h3>
                {disciplinaryRules.length === 0 ? (
                  <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontStyle: 'italic' }}>No disciplinary rules defined.</span>
                ) : (
                  disciplinaryRules.map(h => (
                    <div
                      key={h.id}
                      onMouseEnter={() => setHoveredHabitId(h.id)}
                      onMouseLeave={() => setHoveredHabitId(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '6px',
                        background: 'rgba(255,255,255,0.01)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: 'var(--text)', cursor: 'pointer', flex: 1, margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={h.completed}
                          onChange={() => handleToggleHabit(h.id, h.completed)}
                          style={{ accentColor: 'var(--danger)', cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                        <span style={{ textDecoration: h.completed ? 'line-through' : 'none', color: h.completed ? 'var(--muted)' : 'var(--text)' }}>
                          {h.name}
                        </span>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {h.streak > 0 && (
                          <span style={{ fontSize: '0.65rem', color: 'var(--warning)', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '1px 4px', borderRadius: '4px', fontWeight: 'bold' }}>
                            🔥 {h.streak}d
                          </span>
                        )}
                        {hoveredHabitId === h.id && (
                          <button
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              handleDeleteHabit(h.id)
                            }}
                            style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px' }}
                            title="Delete discipline rule"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pending Tasks Section */}
        <div className="card card-p" style={{ marginBottom: '1.5rem', borderLeft: pending.length > 0 ? '4px solid var(--danger)' : '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} style={{ color: pending.length > 0 ? 'var(--danger)' : 'var(--success)' }} />
              Pending Overdue Tasks
            </h2>
            <span style={{ fontSize: '0.75rem', background: pending.length > 0 ? 'var(--danger-glow)' : 'var(--success-glow)', color: pending.length > 0 ? 'var(--danger)' : 'var(--success)', padding: '0.2rem 0.5rem', borderRadius: '10px', fontWeight: '700' }}>
              {pending.length} pending
            </span>
          </div>

          {loading ? (
            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Loading pending tasks…</div>
          ) : pending.length === 0 ? (
            <div style={{ color: 'var(--success)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              🎉 You have no pending tasks! Great job staying on track.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem' }}>
              {pending.map((t) => (
                <div
                  key={t.id}
                  style={{
                    background: 'var(--bg-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-sm)',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', overflow: 'hidden' }}>
                    <span style={{ fontWeight: '600', fontSize: '0.85rem', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.taskName}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--danger)' }}>
                      📅 {t.dateString} ({t.timeString})
                    </span>
                  </div>

                  <button
                    onClick={() => handleCompletePending(t.id)}
                    style={{
                      background: 'var(--success-glow)',
                      border: '1px solid rgba(16,185,129,0.3)',
                      color: 'var(--success)',
                      cursor: 'pointer',
                      borderRadius: '50%',
                      width: '24px',
                      height: '24px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s',
                    }}
                    title="Mark Done"
                  >
                    <Check size={12} strokeWidth={4} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Row 1: Weekly + Donut */}
        <div className="charts-grid">
          <div className="chart-card">
            <div className="chart-title">Weekly Completion</div>
            <WeeklyBarChart data={data?.weeklyCompletion || []} />
          </div>
          <div className="chart-card">
            <div className="chart-title">Category Distribution (7 days)</div>
            <CategoryDonut data={data?.categoryDistribution || []} />
          </div>
        </div>

        {/* Row 2: Trend */}
        <div className="charts-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="chart-card">
            <div className="chart-title">30-Day Consistency Trend</div>
            <StreakLine data={data?.monthlyTrend || []} />
          </div>
        </div>
      </main>
    </PageAnimate>
  )
}
