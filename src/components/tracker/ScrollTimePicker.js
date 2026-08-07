'use client'

import { useState, useEffect, useRef } from 'react'

export default function ScrollTimePicker({ value, onChange, label }) {
  // Parse initial 24h value (e.g. "09:00" or "21:30")
  const [hour24, minuteStr] = (value || '09:00').split(':')
  const initialHour24 = parseInt(hour24, 10)
  const initialMinute = parseInt(minuteStr, 10)

  const initialAmPm = initialHour24 >= 12 ? 'pm' : 'am'
  let initialHour12 = initialHour24 % 12
  if (initialHour12 === 0) initialHour12 = 12

  const [hour, setHour] = useState(initialHour12)
  const [minute, setMinute] = useState(initialMinute)
  const [ampm, setAmpm] = useState(initialAmPm)

  const hoursList = Array.from({ length: 12 }, (_, i) => i + 1)
  const minutesList = Array.from({ length: 60 }, (_, i) => i)
  const periodsList = ['am', 'pm']

  const hoursRef = useRef(null)
  const minutesRef = useRef(null)
  const periodsRef = useRef(null)

  // Map state back to 24h string
  useEffect(() => {
    let h24 = hour
    if (ampm === 'pm' && h24 !== 12) h24 += 12
    if (ampm === 'am' && h24 === 12) h24 = 0
    const pad = (num) => String(num).padStart(2, '0')
    const newValue = `${pad(h24)}:${pad(minute)}`
    if (newValue !== value) {
      onChange(newValue)
    }
  }, [hour, minute, ampm])

  // Sync scroll positions when value prop changes from outside
  useEffect(() => {
    const [h24, mStr] = (value || '09:00').split(':')
    const h24Int = parseInt(h24, 10)
    const mInt = parseInt(mStr, 10)
    const newAmPm = h24Int >= 12 ? 'pm' : 'am'
    let newH12 = h24Int % 12
    if (newH12 === 0) newH12 = 12

    setHour(newH12)
    setMinute(mInt)
    setAmpm(newAmPm)

    // Scroll columns to position
    scrollToIndex(hoursRef, newH12 - 1)
    scrollToIndex(minutesRef, mInt)
    scrollToIndex(periodsRef, newAmPm === 'am' ? 0 : 1)
  }, [value])

  const scrollToIndex = (ref, index) => {
    if (ref.current) {
      ref.current.scrollTop = index * 40
    }
  }

  const handleScroll = (ref, list, setter) => {
    if (!ref.current) return
    const scrollTop = ref.current.scrollTop
    const index = Math.round(scrollTop / 40)
    if (index >= 0 && index < list.length) {
      setter(list[index])
    }
  }

  const handleItemClick = (ref, idx) => {
    if (ref.current) {
      ref.current.scrollTo({
        top: idx * 40,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '130px' }}>
      <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>{label}</label>
      
      <div className="scroll-picker-container">
        {/* Highlight center line */}
        <div className="scroll-picker-highlight" />

        {/* Hours Column */}
        <div
          ref={hoursRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(hoursRef, hoursList, setHour)}
        >
          <div className="scroll-picker-padding" />
          {hoursList.map((h, i) => (
            <div
              key={h}
              className={`scroll-picker-item ${hour === h ? 'active' : ''}`}
              onClick={() => handleItemClick(hoursRef, i)}
            >
              {h}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        <div style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--text)', opacity: 0.8, paddingBottom: '2px' }}>:</div>

        {/* Minutes Column */}
        <div
          ref={minutesRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(minutesRef, minutesList, setMinute)}
        >
          <div className="scroll-picker-padding" />
          {minutesList.map((m, i) => (
            <div
              key={m}
              className={`scroll-picker-item ${minute === m ? 'active' : ''}`}
              onClick={() => handleItemClick(minutesRef, i)}
            >
              {String(m).padStart(2, '0')}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        {/* AM/PM Column */}
        <div
          ref={periodsRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(periodsRef, periodsList, setAmpm)}
          style={{ maxWidth: '40px' }}
        >
          <div className="scroll-picker-padding" />
          {periodsList.map((p, i) => (
            <div
              key={p}
              className={`scroll-picker-item ${ampm === p ? 'active' : ''}`}
              onClick={() => handleItemClick(periodsRef, i)}
              style={{ fontSize: ampm === p ? '1.1rem' : '0.9rem' }}
            >
              {p}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>
      </div>
    </div>
  )
}
