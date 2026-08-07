'use client'

import { useState, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, parseISO, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns'
import { Plus, Trash2, Check, Clock, Calendar, CheckSquare, Sparkles, FileText, Tag, ChevronDown, Edit2, X, AlertCircle, ListTodo, ClipboardList } from 'lucide-react'
import PageAnimate from '@/components/PageAnimate'
import ScrollTimeRangePicker from './ScrollTimeRangePicker'

export default function ScheduleList({ todayString }) {
  const [activeDate, setActiveDate] = useState(todayString)
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date())
  const [monthSlots, setMonthSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editingSlotId, setEditingSlotId] = useState(null)
  const [isDateClicked, setIsDateClicked] = useState(false) // Only show calendar onload

  // Detail Modal view state
  const [selectedDetailSlot, setSelectedDetailSlot] = useState(null)

  // Habits & Discipline state
  const [habits, setHabits] = useState([])
  const [showAddHabitForm, setShowAddHabitForm] = useState(false)
  const [newHabitName, setNewHabitName] = useState('')
  const [newHabitType, setNewHabitType] = useState('habit') // habit | disciplinary
  const [hoveredHabitId, setHoveredHabitId] = useState(null)

  // Helpers to calculate durations and productive hours
  const getDurationInHours = (startStr, endStr) => {
    if (!startStr || !endStr) return 0
    const [sH, sM] = startStr.split(':').map(Number)
    const [eH, eM] = endStr.split(':').map(Number)
    const startMin = sH * 60 + sM
    const endMin = eH * 60 + eM
    if (endMin <= startMin) return 0
    return Math.round(((endMin - startMin) / 60) * 10) / 10
  }

  const getProductiveHoursForDay = (slots) => {
    return slots
      .filter((s) => (s.category || '').trim().toLowerCase() !== 'break')
      .reduce((sum, s) => sum + getDurationInHours(s.startTime, s.endTime), 0)
  }

  const fetchHabits = async (dateStr) => {
    try {
      const res = await fetch(`/api/habits?date=${dateStr}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setHabits(data)
      }
    } catch (e) {
      console.error('Error fetching habits:', e)
    }
  }

  const handleToggleHabit = async (habitId, currentStatus) => {
    setHabits((prev) =>
      prev.map((h) => (h.id === habitId ? { ...h, completed: !currentStatus } : h))
    )
    await fetch('/api/habits/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: activeDate,
        habitId,
        completed: !currentStatus,
      }),
    })
    fetchHabits(activeDate)
  }

  const handleCreateHabit = async (e) => {
    e.preventDefault()
    if (!newHabitName.trim()) return

    const res = await fetch('/api/habits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newHabitName.trim(),
        type: newHabitType,
      }),
    })

    if (res.ok) {
      setNewHabitName('')
      setShowAddHabitForm(false)
      fetchHabits(activeDate)
    }
  }

  const handleDeleteHabit = async (habitId) => {
    if (confirm('Are you sure you want to delete this habit definition? All logged history will be removed.')) {
      await fetch(`/api/habits?id=${habitId}`, {
        method: 'DELETE'
      })
      fetchHabits(activeDate)
    }
  }

  useEffect(() => {
    if (activeDate) {
      fetchHabits(activeDate)
    }
  }, [activeDate])

  // Dynamic Categories list
  const [categories, setCategories] = useState([])

  // New Slot Form State
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [taskName, setTaskName] = useState('')
  const [category, setCategory] = useState('work')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [subtasks, setSubtasks] = useState([])
  const [newSubtaskText, setNewSubtaskText] = useState('')

  // New Category Creation state
  const [showNewCatInput, setShowNewCatInput] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatColor, setNewCatColor] = useState('#6366f1')

  const presetColors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#64748b']

  // Month & Year Filter Helper lists
  const currentYear = new Date().getFullYear()
  const yearsList = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i)
  const monthsList = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/tracker/categories')
      const data = await res.json()
      if (Array.isArray(data)) {
        setCategories(data)
        if (data.length > 0 && !category) {
          setCategory(data[0].name)
        }
      }
    } catch(e) {
      console.error('Error fetching categories:', e)
    }
  }

  // Fetch slots for current month
  const fetchMonthSlots = async (monthStr) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/tracker/slots?month=${monthStr}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setMonthSlots(data)
      }
    } catch (e) {
      console.error('Error fetching month slots:', e)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    const mStr = format(currentMonthDate, 'yyyy-MM')
    fetchMonthSlots(mStr)
  }, [currentMonthDate])

  const resetForm = () => {
    setTaskName('')
    setDescription('')
    setPriority('medium')
    setSubtasks([])
    setNewSubtaskText('')
    setStartTime('09:00')
    setEndTime('10:00')
    if (categories.length > 0) {
      setCategory(categories[0].name)
    } else {
      setCategory('work')
    }
    setIsEditing(false)
    setEditingSlotId(null)
    setShowNewCatInput(false)
  }

  const handleAddSlot = async (e) => {
    e.preventDefault()
    if (!taskName.trim()) return

    // Past date/time validation
    if (activeDate < todayString) {
      showToast("Cannot schedule tasks on past dates!")
      return
    }

    if (activeDate === todayString) {
      const now = new Date()
      const [sh, sm] = startTime.split(':')
      const slotTime = new Date(`${activeDate}T${sh}:${sm}:00`)
      if (slotTime < now) {
        showToast("Cannot schedule tasks in the past!")
        return
      }
    }

    const payload = {
      taskName: taskName.trim(),
      startTime,
      endTime,
      category,
      description: description.trim() || null,
      priority,
      subtasks: subtasks.length > 0 ? JSON.stringify(subtasks) : null,
    }

    if (isEditing && editingSlotId) {
      // Perform PATCH update
      const res = await fetch(`/api/tracker/slots/${editingSlotId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        setShowAddModal(false)
        resetForm()
        const mStr = format(currentMonthDate, 'yyyy-MM')
        fetchMonthSlots(mStr)
      }
    } else {
      // Perform POST creation
      const res = await fetch('/api/tracker/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          date: activeDate,
        }),
      })

      if (res.ok) {
        setShowAddModal(false)
        resetForm()
        const mStr = format(currentMonthDate, 'yyyy-MM')
        fetchMonthSlots(mStr)
      }
    }
  }

  const handleToggleComplete = async (id, completed) => {
    // Optimistic UI update
    setMonthSlots(prev => prev.map(s => s.id === id ? { ...s, completed } : s))

    await fetch(`/api/tracker/slots/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    })

    const mStr = format(currentMonthDate, 'yyyy-MM')
    fetchMonthSlots(mStr)
  }

  const handleDeleteSlot = async (id) => {
    // Optimistic UI update
    setMonthSlots(prev => prev.filter(s => s.id !== id))

    await fetch(`/api/tracker/slots/${id}`, {
      method: 'DELETE',
    })

    const mStr = format(currentMonthDate, 'yyyy-MM')
    fetchMonthSlots(mStr)
  }

  const handleOpenEditModal = (slot) => {
    setEditingSlotId(slot.id)
    setTaskName(slot.taskName)
    setStartTime(slot.startTime)
    setEndTime(slot.endTime)
    setCategory(slot.category)
    setDescription(slot.description || '')
    setPriority(slot.priority || 'medium')

    let parsedSubtasks = []
    if (slot.subtasks) {
      try {
        parsedSubtasks = JSON.parse(slot.subtasks)
      } catch (e) {
        console.error(e)
      }
    }
    setSubtasks(parsedSubtasks)
    setNewSubtaskText('')
    setActiveDate(format(new Date(slot.date), 'yyyy-MM-dd'))
    setIsEditing(true)
    setShowAddModal(true)
  }

  // Handle inline checklist checkoff
  const handleToggleSubtaskInList = async (slotId, subtaskId) => {
    const slot = monthSlots.find(s => s.id === slotId)
    if (!slot) return

    let currentSubtasks = []
    if (slot.subtasks) {
      try {
        currentSubtasks = JSON.parse(slot.subtasks)
      } catch (e) {
        console.error(e)
      }
    }

    const updatedSubtasks = currentSubtasks.map(sub => 
      sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
    )

    // Calculate subtask completion
    const totalSubs = updatedSubtasks.length
    const completedSubs = updatedSubtasks.filter(s => s.completed).length
    const completed = totalSubs > 0 ? (completedSubs === totalSubs) : slot.completed

    // Optimistic state update
    setMonthSlots(prev => prev.map(s => s.id === slotId ? {
      ...s,
      subtasks: JSON.stringify(updatedSubtasks),
      completed
    } : s))

    // Call API PATCH
    await fetch(`/api/tracker/slots/${slotId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subtasks: JSON.stringify(updatedSubtasks),
        completed
      })
    })

    const mStr = format(currentMonthDate, 'yyyy-MM')
    fetchMonthSlots(mStr)
  }

  // Create Category
  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return
    const res = await fetch('/api/tracker/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newCatName.trim(),
        color: newCatColor
      })
    })
    if (res.ok) {
      await fetchCategories()
      setCategory(newCatName.trim().toLowerCase())
      setNewCatName('')
      setShowNewCatInput(false)
    }
  }

  // Subtask Modal Add/Remove
  const handleAddSubtask = () => {
    if (!newSubtaskText.trim()) return
    const newSub = {
      id: String(Date.now()),
      text: newSubtaskText.trim(),
      completed: false
    }
    setSubtasks([...subtasks, newSub])
    setNewSubtaskText('')
  }

  const handleRemoveSubtask = (id) => {
    setSubtasks(subtasks.filter(s => s.id !== id))
  }

  const handleToggleSubtaskInModal = (id) => {
    setSubtasks(subtasks.map(s => s.id === id ? { ...s, completed: !s.completed } : s))
  }

  // Calendar navigation
  const handlePrevMonth = () => setCurrentMonthDate(prev => subMonths(prev, 1))
  const handleNextMonth = () => setCurrentMonthDate(prev => addMonths(prev, 1))

  const handleMonthSelect = (mIdx) => {
    const newDate = new Date(currentMonthDate.getFullYear(), mIdx, 1)
    setCurrentMonthDate(newDate)
  }

  const handleYearSelect = (year) => {
    const newDate = new Date(year, currentMonthDate.getMonth(), 1)
    setCurrentMonthDate(newDate)
  }

  const daysInMonth = () => {
    const start = startOfWeek(startOfMonth(currentMonthDate))
    const end = endOfWeek(endOfMonth(currentMonthDate))
    return eachDayOfInterval({ start, end })
  }

  // Filter slots for the active clicked date
  const activeDaySlots = monthSlots.filter(s => format(new Date(s.date), 'yyyy-MM-dd') === activeDate)

  // Completion stats for active day
  const totalSlots = activeDaySlots.length
  const completedSlots = activeDaySlots.filter(s => s.completed).length
  let progressPct = 0
  if (totalSlots > 0) {
    progressPct = Math.round((completedSlots / totalSlots) * 100)
  }

  const handleDateClick = (dateStr) => {
    setActiveDate(dateStr)
    setIsDateClicked(true) // Show schedule slots card next to it
  }

  // Helpers for Category Color
  const getCategoryColor = (catName) => {
    const match = categories.find(c => c.name.toLowerCase() === catName.toLowerCase())
    return match ? match.color : 'var(--primary)'
  }

  // Helpers for Priority Styles
  const getPriorityStyle = (p) => {
    switch (p) {
      case 'high': return { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.3)', color: '#ef4444' }
      case 'low': return { bg: 'rgba(16, 185, 129, 0.15)', border: 'rgba(16, 185, 129, 0.3)', color: '#10b981' }
      default: return { bg: 'rgba(245, 158, 11, 0.15)', border: 'rgba(245, 158, 11, 0.3)', color: '#f59e0b' }
    }
  }

  // Calendar rendering widget code block
  const renderCalendarCard = (customStyle = {}, isLarge = false) => (
    <div className="card card-p" style={{ display: 'flex', flexDirection: 'column', gap: isLarge ? '1.5rem' : '1rem', height: 'fit-content', width: '100%', padding: isLarge ? 'var(--card-large-pad, 2.25rem)' : '1.25rem', transition: 'all 0.3s ease', ...customStyle }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {/* Month Dropdown Select */}
          <select
            value={currentMonthDate.getMonth()}
            onChange={(e) => handleMonthSelect(parseInt(e.target.value))}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              color: 'var(--text)',
              fontSize: isLarge ? '0.95rem' : '0.8rem',
              fontWeight: '600',
              padding: '0.3rem 0.5rem',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {monthsList.map((m, idx) => (
              <option key={m} value={idx} style={{ background: 'var(--bg-2)' }}>{m}</option>
            ))}
          </select>

          {/* Year Dropdown Select */}
          <select
            value={currentMonthDate.getFullYear()}
            onChange={(e) => handleYearSelect(parseInt(e.target.value))}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              color: 'var(--text)',
              fontSize: isLarge ? '0.95rem' : '0.8rem',
              fontWeight: '600',
              padding: '0.3rem 0.5rem',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {yearsList.map((y) => (
              <option key={y} value={y} style={{ background: 'var(--bg-2)' }}>{y}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.3rem' }}>
          <button onClick={handlePrevMonth} className="btn-nav" style={{ padding: '0.3rem 0.6rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text)', cursor: 'pointer', fontSize: isLarge ? '0.95rem' : '0.8rem' }}>←</button>
          <button onClick={handleNextMonth} className="btn-nav" style={{ padding: '0.3rem 0.6rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text)', cursor: 'pointer', fontSize: isLarge ? '0.95rem' : '0.8rem' }}>→</button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: isLarge ? '8px' : '4px', textAlign: 'center', fontSize: isLarge ? '0.85rem' : '0.75rem' }}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
          <div key={d} style={{ color: 'var(--muted)', fontWeight: 600, paddingBottom: '0.5rem' }}>{d}</div>
        ))}

        {daysInMonth().map((day, idx) => {
          const dateStr = format(day, 'yyyy-MM-dd')
          const isSelected = dateStr === activeDate
          const isTodayDate = isToday(day)
          const isCurrentMonth = format(day, 'MM') === format(currentMonthDate, 'MM')
          
          // Check if this date has any slots scheduled
          const hasSlots = monthSlots.some(s => format(new Date(s.date), 'yyyy-MM-dd') === dateStr)

          return (
            <button
              key={idx}
              onClick={() => handleDateClick(dateStr)}
              style={{
                background: isSelected 
                  ? 'var(--primary)' 
                  : hasSlots 
                    ? 'rgba(99, 102, 241, 0.15)' 
                    : isTodayDate 
                      ? 'var(--primary-glow)' 
                      : 'transparent',
                border: isSelected 
                  ? '1px solid var(--primary)' 
                  : hasSlots 
                    ? '1px solid var(--primary-lt)' 
                    : isTodayDate 
                      ? '1px solid var(--primary-lt)' 
                      : '1px solid transparent',
                borderRadius: '50%',
                width: '100%',
                aspectRatio: '1',
                maxWidth: isLarge ? '56px' : '38px',
                color: isSelected ? '#fff' : hasSlots ? 'var(--primary-lt)' : isCurrentMonth ? 'var(--text)' : 'var(--muted)',
                cursor: 'pointer',
                fontWeight: isSelected || hasSlots || isTodayDate ? '700' : '400',
                fontSize: isLarge ? '1rem' : '0.8rem',
                transition: 'all 0.2s',
                margin: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              className="calendar-day-btn"
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
        <div style={{ fontSize: isLarge ? '0.9rem' : '0.8rem', color: 'var(--subtle)', marginBottom: '0.25rem' }}>
          Selected: <strong>{format(new Date(activeDate), 'EEEE, MMMM d')}</strong>
        </div>
        <div className="day-progress" style={{ margin: 0, padding: 0, background: 'none', border: 'none' }}>
          <div className="day-progress-bar" style={{ height: '8px', background: 'rgba(255,255,255,0.06)' }}>
            <div className="day-progress-fill" style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, var(--primary), var(--success))' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '0.4rem', color: 'var(--subtle)' }}>
            <span>Progress: <strong>{progressPct}%</strong></span>
            <span>{completedSlots}/{totalSlots} tasks</span>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {!isDateClicked ? (
        /* On Load: Center Calendar widget only (rendered LARGE) */
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '68vh', padding: '1rem' }} className="animate-fadeIn">
          {renderCalendarCard({ maxWidth: '540px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }, true)}
        </div>
      ) : (
        /* On Date Clicked: Expand Grid displaying Calendar + Day's list (Previous UI Style) */
        <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '2rem', marginTop: '1rem' }} className="tracker-layout-container animate-fadeIn">
          
          {/* Calendar on the Left */}
          {renderCalendarCard({ maxWidth: '360px' }, false)}

          {/* Previous UI: Single Date Scheduled Slots card on the Right */}
          <div className="card card-p" style={{ flex: 1, minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckSquare size={16} style={{ color: 'var(--success)' }} /> Scheduled Slots
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--subtle)', fontWeight: '600', background: 'rgba(255,255,255,0.05)', padding: '0.25rem 0.6rem', borderRadius: '12px' }}>
                Total Productive: <strong style={{ color: 'var(--success)' }}>{getProductiveHoursForDay(activeDaySlots)} hrs</strong>
              </span>
            </h3>

            {loading ? (
              <div style={{ color: 'var(--muted)', textAlign: 'center', padding: '3rem' }}>Loading schedule…</div>
            ) : activeDaySlots.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '6rem 2rem', color: 'var(--muted)', gap: '0.5rem', flex: 1 }}>
                <Sparkles size={28} style={{ opacity: 0.3 }} />
                <span style={{ fontSize: '0.85rem' }}>No slots scheduled for this day yet.</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '60vh', overflowY: 'auto', paddingRight: '0.4rem' }}>
                {activeDaySlots.map((slot) => {
                  const catColor = getCategoryColor(slot.category)
                  const priStyle = getPriorityStyle(slot.priority)
                  let parsedSubtasks = []
                  if (slot.subtasks) {
                    try {
                      parsedSubtasks = JSON.parse(slot.subtasks)
                    } catch (e) {
                      console.error(e)
                    }
                  }

                  return (
                    <div
                      key={slot.id}
                      onClick={() => setSelectedDetailSlot(slot)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--r)',
                        padding: '0.9rem 1.25rem',
                        borderLeft: `4px solid ${catColor}`,
                        opacity: slot.completed ? 0.75 : 1,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      className="slot-card-item card-hover-effect"
                    >
                      {/* Top row: Checkbox, Name, Badge, Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleToggleComplete(slot.id, !slot.completed)
                            }}
                            style={{
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              border: `2px solid ${slot.completed ? 'var(--success)' : 'var(--border-act)'}`,
                              background: slot.completed ? 'var(--success)' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                            }}
                          >
                            {slot.completed && <Check size={12} strokeWidth={4} />}
                          </button>

                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{
                              fontWeight: 600,
                              fontSize: '0.95rem',
                              textDecoration: slot.completed ? 'line-through' : 'none',
                              color: slot.completed ? 'var(--subtle)' : 'var(--text)',
                            }}>
                              {slot.taskName}
                            </span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.1rem' }}>
                              ⏱️ {slot.startTime} - {slot.endTime}
                              {parsedSubtasks.length > 0 && (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', color: 'var(--primary-lt)' }}>
                                  <ListTodo size={11} /> {parsedSubtasks.filter(s => s.completed).length}/{parsedSubtasks.length}
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Priority Badge & Category Badge */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          {slot.category.trim().toLowerCase() !== 'break' && (
                            <span
                              style={{
                                background: 'rgba(16, 185, 129, 0.08)',
                                color: 'var(--success)',
                                fontSize: '0.65rem',
                                fontWeight: '700',
                                border: '1px solid rgba(16, 185, 129, 0.2)',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                textTransform: 'uppercase',
                              }}
                            >
                              🔥 {getDurationInHours(slot.startTime, slot.endTime)}h Prod
                            </span>
                          )}

                          <span
                            style={{
                              background: priStyle.bg,
                              color: priStyle.color,
                              border: `1px solid ${priStyle.border}`,
                              fontSize: '0.6rem',
                              fontWeight: '800',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                              letterSpacing: '0.3px'
                            }}
                          >
                            {slot.priority}
                          </span>
                          
                          <span
                            className="status-badge"
                            style={{
                              background: `rgba(255,255,255,0.03)`,
                              color: catColor,
                              fontSize: '0.65rem',
                              fontWeight: '700',
                              border: `1px solid ${catColor}40`,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                            }}
                          >
                            {slot.category}
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      {slot.description && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--subtle)', marginTop: '0.5rem', fontStyle: 'italic', paddingLeft: '2.25rem' }}>
                          {slot.description}
                        </div>
                      )}

                      {/* Subtasks checklists inside active list with instant checkoff */}
                      {parsedSubtasks.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.6rem', paddingLeft: '2.25rem', borderLeft: '1px solid var(--border)' }}>
                          {parsedSubtasks.map((sub) => (
                            <label
                              key={sub.id}
                              onClick={(e) => e.stopPropagation()}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text)', cursor: 'pointer' }}
                            >
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={(e) => {
                                  e.stopPropagation()
                                  handleToggleSubtaskInList(slot.id, sub.id)
                                }}
                                style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                              />
                              <span style={{
                                textDecoration: sub.completed ? 'line-through' : 'none',
                                color: sub.completed ? 'var(--muted)' : 'var(--text)',
                                transition: 'color 0.2s'
                              }}>
                                {sub.text}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Habits & Discipline Checklist inside the Agenda Card! */}
            <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
              <h4 style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.5px', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ClipboardList size={14} style={{ color: 'var(--primary-lt)' }} /> Habits & Discipline
                </span>
                <button
                  onClick={() => setShowAddHabitForm(!showAddHabitForm)}
                  className="btn-ghost"
                  style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.15rem', borderRadius: '4px' }}
                >
                  <Plus size={10} /> Add
                </button>
              </h4>

              {/* Inline habits creator form */}
              {showAddHabitForm && (
                <form onSubmit={handleCreateHabit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)', marginBottom: '1.25rem', width: '100%', animation: 'fadeIn 0.2s ease' }}>
                  <input
                    type="text"
                    placeholder="E.g., No Sugar, Sleep 8h..."
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    style={{
                      flex: 2,
                      minWidth: '150px',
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
                      minWidth: '110px',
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
                    <option value="habit" style={{ background: 'var(--bg-2)' }}>Habit</option>
                    <option value="disciplinary" style={{ background: 'var(--bg-2)' }}>Discipline</option>
                  </select>
                  <button
                    type="submit"
                    className="gradient-glow-btn"
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem', height: '30px', borderRadius: '6px', border: 'none', cursor: 'pointer' }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddHabitForm(false)}
                    className="btn-ghost"
                    style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', height: '30px', borderRadius: '6px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </form>
              )}
              
              {habits.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontStyle: 'italic' }}>
                  No habits defined yet. Click "+ Add" above to create habits directly!
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  {/* Habits Column */}
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--primary-lt)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.2px', display: 'block', marginBottom: '0.6rem' }}>
                      Habits Progress
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {habits.filter(h => h.type === 'habit').map((h) => (
                        <div
                          key={h.id}
                          onClick={() => handleToggleHabit(h.id, h.completed)}
                          onMouseEnter={() => setHoveredHabitId(h.id)}
                          onMouseLeave={() => setHoveredHabitId(null)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            background: 'rgba(255,255,255,0.01)',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            transition: 'all 0.15s',
                          }}
                          className="habit-item-row"
                        >
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '4px',
                              border: `1.5px solid ${h.completed ? 'var(--success)' : 'var(--border-act)'}`,
                              background: h.completed ? 'var(--success)' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                            }}
                          >
                            {h.completed && <Check size={10} strokeWidth={4} />}
                          </div>
                          <span style={{ textDecoration: h.completed ? 'line-through' : 'none', color: h.completed ? 'var(--subtle)' : 'var(--text)' }}>
                            {h.name}
                          </span>

                          {/* Streak badge */}
                          {h.streak > 0 && (
                            <span style={{ fontSize: '0.65rem', color: 'var(--warning)', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '1px 4px', borderRadius: '4px', marginLeft: 'auto', fontWeight: 'bold' }}>
                              🔥 {h.streak}d
                            </span>
                          )}

                          {/* Delete button on hover */}
                          {hoveredHabitId === h.id && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteHabit(h.id)
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--danger)',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                                alignItems: 'center',
                                marginLeft: h.streak > 0 ? '0.4rem' : 'auto'
                              }}
                              title="Delete habit"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                      {habits.filter(h => h.type === 'habit').length === 0 && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontStyle: 'italic' }}>None defined.</span>
                      )}
                    </div>
                  </div>

                  {/* Discipline Column */}
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--danger)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.2px', display: 'block', marginBottom: '0.6rem' }}>
                      Discipline Logs
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {habits.filter(h => h.type === 'disciplinary').map((h) => (
                        <div
                          key={h.id}
                          onClick={() => handleToggleHabit(h.id, h.completed)}
                          onMouseEnter={() => setHoveredHabitId(h.id)}
                          onMouseLeave={() => setHoveredHabitId(null)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            background: 'rgba(255,255,255,0.01)',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            transition: 'all 0.15s',
                          }}
                          className="habit-item-row"
                        >
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '4px',
                              border: `1.5px solid ${h.completed ? 'var(--danger)' : 'var(--border-act)'}`,
                              background: h.completed ? 'var(--danger)' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                            }}
                          >
                            {h.completed && <Check size={10} strokeWidth={4} />}
                          </div>
                          <span style={{ textDecoration: h.completed ? 'line-through' : 'none', color: h.completed ? 'var(--subtle)' : 'var(--text)' }}>
                            {h.name}
                          </span>

                          {/* Streak badge */}
                          {h.streak > 0 && (
                            <span style={{ fontSize: '0.65rem', color: 'var(--warning)', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '1px 4px', borderRadius: '4px', marginLeft: 'auto', fontWeight: 'bold' }}>
                              🔥 {h.streak}d
                            </span>
                          )}

                          {/* Delete button on hover */}
                          {hoveredHabitId === h.id && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteHabit(h.id)
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--danger)',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                                alignItems: 'center',
                                marginLeft: h.streak > 0 ? '0.4rem' : 'auto'
                              }}
                              title="Delete discipline rule"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                      {habits.filter(h => h.type === 'disciplinary').length === 0 && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontStyle: 'italic' }}>None defined.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Detail View Modal */}
      {selectedDetailSlot && (
        <div className="scheduler-modal-overlay" onClick={() => setSelectedDetailSlot(null)}>
          <div className="scheduler-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px', padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <div>
                <span
                  style={{
                    background: getPriorityStyle(selectedDetailSlot.priority).bg,
                    color: getPriorityStyle(selectedDetailSlot.priority).color,
                    border: `1px solid ${getPriorityStyle(selectedDetailSlot.priority).border}`,
                    fontSize: '0.65rem',
                    fontWeight: '800',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    display: 'inline-block',
                    marginBottom: '0.5rem'
                  }}
                >
                  {selectedDetailSlot.priority} Priority
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                  {selectedDetailSlot.taskName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedDetailSlot(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', opacity: 0.7, padding: '0.2rem', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Body Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9rem' }}>
              {/* Category & Time */}
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--subtle)' }}>
                  <Clock size={15} /> {selectedDetailSlot.startTime} - {selectedDetailSlot.endTime}
                </span>
                <span
                  style={{
                    background: `rgba(255,255,255,0.03)`,
                    color: getCategoryColor(selectedDetailSlot.category),
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    border: `1px solid ${getCategoryColor(selectedDetailSlot.category)}40`,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    textTransform: 'uppercase',
                  }}
                >
                  {selectedDetailSlot.category}
                </span>
              </div>

              {/* Description */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Description</span>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border)', color: 'var(--text)', fontSize: '0.85rem', lineHeight: '1.4', whiteSpace: 'pre-wrap' }}>
                  {selectedDetailSlot.description || 'No description provided.'}
                </div>
              </div>

              {/* Subtasks */}
              {(() => {
                let parsed = []
                if (selectedDetailSlot.subtasks) {
                  try {
                    parsed = JSON.parse(selectedDetailSlot.subtasks)
                  } catch (e) {
                    console.error(e)
                  }
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
                      Subtasks checklist ({parsed.filter(s => s.completed).length}/{parsed.length})
                    </span>
                    {parsed.length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontStyle: 'italic' }}>No subtasks set.</span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        {parsed.map(sub => (
                          <label key={sub.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text)', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={sub.completed}
                              onChange={() => {
                                handleToggleSubtaskInList(selectedDetailSlot.id, sub.id)
                                // Update detail slot state locally so UI updates immediately!
                                setSelectedDetailSlot(prev => {
                                  const subs = JSON.parse(prev.subtasks).map(s => s.id === sub.id ? { ...s, completed: !s.completed } : s)
                                  return { ...prev, subtasks: JSON.stringify(subs) }
                                })
                              }}
                              style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                            />
                            <span style={{ textDecoration: sub.completed ? 'line-through' : 'none', color: sub.completed ? 'var(--muted)' : 'var(--text)' }}>
                              {sub.text}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>

            {/* Actions Footer */}
            <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  handleDeleteSlot(selectedDetailSlot.id)
                  setSelectedDetailSlot(null)
                }}
                className="btn-ghost"
                style={{ height: '36px', width: '90px', color: 'var(--danger)', border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '0.85rem' }}
              >
                Delete
              </button>
              <button
                onClick={() => {
                  handleOpenEditModal(selectedDetailSlot)
                  setSelectedDetailSlot(null)
                }}
                className="gradient-glow-btn"
                style={{ height: '36px', width: '100px', fontSize: '0.85rem' }}
              >
                Edit Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unified Add/Edit Scheduler Popup Modal */}
      {showAddModal && (
        <div className="scheduler-modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="scheduler-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <Clock size={16} style={{ color: 'var(--primary-lt)' }} /> {isEditing ? 'Edit Scheduled Slot' : 'Schedule Time Slot'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', opacity: 0.7, padding: '0.2rem', display: 'flex', alignItems: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSlot} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', position: 'relative', minHeight: '380px', paddingBottom: '3.5rem' }}>
              {/* Task Name */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Task/Goal Name</label>
                <div className="aesthetic-input-container">
                  <span className="aesthetic-input-icon">
                    <FileText size={15} />
                  </span>
                  <input
                    type="text"
                    placeholder="What are you working on?"
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    className="aesthetic-input-field"
                    required
                  />
                </div>
              </div>

              {/* Description */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Description</label>
                <textarea
                  placeholder="Add some details about this task..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-sm)',
                    color: 'var(--text)',
                    padding: '0.5rem 0.75rem',
                    fontSize: '0.85rem',
                    minHeight: '60px',
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Row: Category select & Priority select */}
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, minWidth: '150px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Category</label>
                    <button
                      type="button"
                      onClick={() => setShowNewCatInput(!showNewCatInput)}
                      style={{ background: 'none', border: 'none', color: 'var(--primary-lt)', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {showNewCatInput ? 'Cancel' : '+ New'}
                    </button>
                  </div>

                  {!showNewCatInput ? (
                    <div className="aesthetic-select-container">
                      <span className="aesthetic-select-icon">
                        <Tag size={14} />
                      </span>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="aesthetic-select-field"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.name} style={{ background: 'var(--bg-2)' }}>
                            {cat.name.charAt(0).toUpperCase() + cat.name.slice(1)}
                          </option>
                        ))}
                      </select>
                      <span style={{ position: 'absolute', right: '8px', pointerEvents: 'none', color: 'var(--muted)', display: 'flex', alignItems: 'center' }}>
                        <ChevronDown size={14} />
                      </span>
                    </div>
                  ) : (
                    /* Inline custom category creator */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', background: 'var(--bg-2)', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <input
                        type="text"
                        placeholder="Cat name..."
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          borderRadius: '4px',
                          color: 'var(--text)',
                          padding: '0.25rem 0.5rem',
                          fontSize: '0.8rem',
                          outline: 'none',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem' }}>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {presetColors.map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => setNewCatColor(col)}
                              style={{
                                width: '14px',
                                height: '14px',
                                borderRadius: '50%',
                                background: col,
                                border: newCatColor === col ? '2px solid #fff' : 'none',
                                cursor: 'pointer',
                              }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleCreateCategory}
                          className="btn-today-reset"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem', height: '24px' }}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, minWidth: '130px' }}>
                  <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Priority</label>
                  <div className="aesthetic-select-container">
                    <span className="aesthetic-select-icon">
                      <AlertCircle size={14} />
                    </span>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="aesthetic-select-field"
                    >
                      <option value="low" style={{ background: 'var(--bg-2)' }}>Low</option>
                      <option value="medium" style={{ background: 'var(--bg-2)' }}>Medium</option>
                      <option value="high" style={{ background: 'var(--bg-2)' }}>High</option>
                    </select>
                    <span style={{ position: 'absolute', right: '8px', pointerEvents: 'none', color: 'var(--muted)', display: 'flex', alignItems: 'center' }}>
                      <ChevronDown size={14} />
                    </span>
                  </div>
                </div>
              </div>

              {/* Time Range Selector */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Time Range</label>
                <ScrollTimeRangePicker
                  startTime={startTime}
                  endTime={endTime}
                  onChangeStart={setStartTime}
                  onChangeEnd={setEndTime}
                />
              </div>

              {/* Subtasks checklist creator */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Subtasks Checklist</label>
                
                {subtasks.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', background: 'var(--bg-input)', padding: '0.5rem 0.75rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)', maxHeight: '100px', overflowY: 'auto' }}>
                    {subtasks.map((sub) => (
                      <div key={sub.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text)', cursor: 'pointer', flex: 1 }}>
                          <input
                            type="checkbox"
                            checked={sub.completed}
                            onChange={() => handleToggleSubtaskInModal(sub.id)}
                            style={{ accentColor: 'var(--primary)' }}
                          />
                          <span style={{ textDecoration: sub.completed ? 'line-through' : 'none', color: sub.completed ? 'var(--muted)' : 'var(--text)' }}>
                            {sub.text}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveSubtask(sub.id)}
                          style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.1rem' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="New subtask..."
                    value={newSubtaskText}
                    onChange={(e) => setNewSubtaskText(e.target.value)}
                    style={{
                      flex: 1,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-sm)',
                      color: 'var(--text)',
                      padding: '0.35rem 0.6rem',
                      fontSize: '0.8rem',
                      outline: 'none',
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddSubtask()
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="btn-today-reset"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px' }}
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Bottom Actions Row (Add Slot button at Right Bottom!) */}
              <div style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                left: 0,
                display: 'flex',
                gap: '0.75rem',
                borderTop: '1px solid var(--border)',
                paddingTop: '0.75rem',
                justifyContent: 'flex-end',
                background: 'var(--bg-2)'
              }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-ghost"
                  style={{ width: '100px', height: '36px', borderRadius: 'var(--r-sm)', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="gradient-glow-btn"
                  style={{ width: '140px', height: '36px', fontSize: '0.85rem' }}
                >
                  {isEditing ? 'Save Changes' : 'Schedule Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast animate-slideUp">
          <AlertCircle size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Floating Action Button (FAB) at Right Bottom for scheduling */}
      <button
        style={{
          position: 'fixed',
          bottom: '2.5rem',
          right: '2.5rem',
          zIndex: 99,
          width: '56px',
          height: '56px',
          borderRadius: '14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--primary)',
          boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
          border: 'none',
          color: '#fff',
          cursor: 'pointer',
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}
        onClick={() => {
          resetForm()
          setShowAddModal(true)
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.08)'
          e.currentTarget.style.boxShadow = '0 10px 28px rgba(99, 102, 241, 0.55)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)'
          e.currentTarget.style.boxShadow = '0 8px 24px rgba(99, 102, 241, 0.4)'
        }}
      >
        <Plus size={24} />
      </button>
    </>
  )
}
