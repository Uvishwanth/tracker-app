'use client'

import { useState } from 'react'
import { format, isToday } from 'date-fns'
import { toggleProgress, updateNotes } from '@/app/actions'

export default function TrackerGrid({ initialDays }) {
  const [days, setDays] = useState(initialDays)
  const [selectedDay, setSelectedDay] = useState(null)
  const [notes, setNotes] = useState('')

  const handleToggle = async (e, dayIndex) => {
    e.stopPropagation()
    const day = days[dayIndex]
    const newStatus = !day.completed
    
    // Optimistic update
    const updatedDays = [...days]
    updatedDays[dayIndex] = { ...day, completed: newStatus }
    setDays(updatedDays)

    try {
      await toggleProgress(day.dateString, newStatus)
    } catch (error) {
      console.error('Failed to update progress:', error)
      // Revert on error
      setDays(days)
    }
  }

  const openModal = (day) => {
    setSelectedDay(day)
    setNotes(day.notes || '')
  }

  const saveNotes = async () => {
    const dayIndex = days.findIndex(d => d.dateString === selectedDay.dateString)
    const updatedDays = [...days]
    updatedDays[dayIndex] = { ...selectedDay, notes }
    setDays(updatedDays)
    
    try {
      await updateNotes(selectedDay.dateString, notes)
      setSelectedDay(null)
    } catch (error) {
      console.error('Failed to save notes:', error)
    }
  }

  const completedCount = days.filter(d => d.completed).length
  const progressPercent = (completedCount / days.length) * 100

  return (
    <>
      <div className="progress-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ color: 'var(--muted)' }}>Monthly Progress</span>
          <span style={{ fontWeight: 'bold' }}>{Math.round(progressPercent)}%</span>
        </div>
        <div className="progress-bar-container">
          <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      <div className="dashboard-grid">
        {days.map((day, index) => (
          <div 
            key={day.dateString}
            className={`day-card ${day.completed ? 'completed' : ''} ${isToday(new Date(day.date)) ? 'today' : ''}`}
            onClick={() => openModal(day)}
          >
            {isToday(new Date(day.date)) && (
              <span style={{ 
                position: 'absolute', 
                top: '8px', 
                right: '8px', 
                fontSize: '0.6rem', 
                background: 'var(--primary)', 
                padding: '2px 6px', 
                borderRadius: '4px',
                fontWeight: 'bold'
              }}>TODAY</span>
            )}
            <span className="date-num">{format(new Date(day.date), 'd')}</span>
            <span className="day-name">{format(new Date(day.date), 'EEE')}</span>
            <div 
              className="status-indicator" 
              onClick={(e) => handleToggle(e, index)}
              style={{ cursor: 'pointer', padding: '10px', margin: '-10px' }}
            ></div>
          </div>
        ))}
      </div>

      {selectedDay && (
        <div className="overlay" onClick={() => setSelectedDay(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{format(new Date(selectedDay.date), 'MMMM d, yyyy')}</h2>
            <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>Add notes for this day</p>
            
            <textarea 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How was your day? What did you achieve?"
            />

            <div className="btn-group">
              <button className="btn-ghost" onClick={() => setSelectedDay(null)}>Cancel</button>
              <button className="btn-primary" onClick={saveNotes}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
