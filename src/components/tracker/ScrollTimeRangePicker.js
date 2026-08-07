'use client'

import { useState, useEffect, useRef } from 'react'

export default function ScrollTimeRangePicker({ startTime, endTime, onChangeStart, onChangeEnd }) {
  // Parse start time
  const [startH24, startMStr] = (startTime || '09:00').split(':')
  const initialStartH24 = parseInt(startH24, 10)
  const initialStartM = parseInt(startMStr, 10)
  const initialStartAmPm = initialStartH24 >= 12 ? 'pm' : 'am'
  let initialStartH12 = initialStartH24 % 12
  if (initialStartH12 === 0) initialStartH12 = 12

  // Parse end time
  const [endH24, endMStr] = (endTime || '10:00').split(':')
  const initialEndH24 = parseInt(endH24, 10)
  const initialEndM = parseInt(endMStr, 10)
  const initialEndAmPm = initialEndH24 >= 12 ? 'pm' : 'am'
  let initialEndH12 = initialEndH24 % 12
  if (initialEndH12 === 0) initialEndH12 = 12

  // States
  const [sHour, setSHour] = useState(initialStartH12)
  const [sMinute, setSMinute] = useState(initialStartM)
  const [sAmpm, setSAmpm] = useState(initialStartAmPm)

  const [eHour, setEHour] = useState(initialEndH12)
  const [eMinute, setEMinute] = useState(initialEndM)
  const [eAmpm, setEAmpm] = useState(initialEndAmPm)

  const hoursList = Array.from({ length: 12 }, (_, i) => i + 1)
  const minutesList = Array.from({ length: 60 }, (_, i) => i)
  const periodsList = ['am', 'pm']

  // Refs for scrolling
  const sHoursRef = useRef(null)
  const sMinutesRef = useRef(null)
  const sPeriodsRef = useRef(null)

  const eHoursRef = useRef(null)
  const eMinutesRef = useRef(null)
  const ePeriodsRef = useRef(null)

  // Map start state back to 24h string
  useEffect(() => {
    let h24 = sHour
    if (sAmpm === 'pm' && h24 !== 12) h24 += 12
    if (sAmpm === 'am' && h24 === 12) h24 = 0
    const pad = (num) => String(num).padStart(2, '0')
    const newValue = `${pad(h24)}:${pad(sMinute)}`
    if (newValue !== startTime) {
      onChangeStart(newValue)
    }
  }, [sHour, sMinute, sAmpm])

  // Map end state back to 24h string
  useEffect(() => {
    let h24 = eHour
    if (eAmpm === 'pm' && h24 !== 12) h24 += 12
    if (eAmpm === 'am' && h24 === 12) h24 = 0
    const pad = (num) => String(num).padStart(2, '0')
    const newValue = `${pad(h24)}:${pad(eMinute)}`
    if (newValue !== endTime) {
      onChangeEnd(newValue)
    }
  }, [eHour, eMinute, eAmpm])

  // Sync scroll positions when value props change
  useEffect(() => {
    const syncTime = (val, setH, setM, setA, hRef, mRef, pRef) => {
      const [h24, mStr] = (val || '09:00').split(':')
      const h24Int = parseInt(h24, 10)
      const mInt = parseInt(mStr, 10)
      const ampmVal = h24Int >= 12 ? 'pm' : 'am'
      let h12 = h24Int % 12
      if (h12 === 0) h12 = 12

      setH(h12)
      setM(mInt)
      setA(ampmVal)

      scrollToIndex(hRef, h12 - 1)
      scrollToIndex(mRef, mInt)
      scrollToIndex(pRef, ampmVal === 'am' ? 0 : 1)
    }

    syncTime(startTime, setSHour, setSMinute, setSAmpm, sHoursRef, sMinutesRef, sPeriodsRef)
    syncTime(endTime, setEHour, setEMinute, setEAmpm, eHoursRef, eMinutesRef, ePeriodsRef)
  }, [startTime, endTime])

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, minWidth: '320px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', paddingRight: '1rem' }}>
        <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Start Time</label>
        <label style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600, marginRight: '4rem' }}>End Time</label>
      </div>

      <div className="scroll-picker-container" style={{ gap: '0.15rem' }}>
        {/* Center highlight overlay */}
        <div className="scroll-picker-highlight" />

        {/* ==================== START TIME ==================== */}
        {/* Hours */}
        <div
          ref={sHoursRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(sHoursRef, hoursList, setSHour)}
        >
          <div className="scroll-picker-padding" />
          {hoursList.map((h, i) => (
            <div
              key={`sh-${h}`}
              className={`scroll-picker-item ${sHour === h ? 'active' : ''}`}
              onClick={() => handleItemClick(sHoursRef, i)}
            >
              {h}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        <div className="picker-colon">:</div>

        {/* Minutes */}
        <div
          ref={sMinutesRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(sMinutesRef, minutesList, setSMinute)}
        >
          <div className="scroll-picker-padding" />
          {minutesList.map((m, i) => (
            <div
              key={`sm-${m}`}
              className={`scroll-picker-item ${sMinute === m ? 'active' : ''}`}
              onClick={() => handleItemClick(sMinutesRef, i)}
            >
              {String(m).padStart(2, '0')}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        {/* AM/PM */}
        <div
          ref={sPeriodsRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(sPeriodsRef, periodsList, setSAmpm)}
          style={{ maxWidth: '35px' }}
        >
          <div className="scroll-picker-padding" />
          {periodsList.map((p, i) => (
            <div
              key={`sp-${p}`}
              className={`scroll-picker-item ${sAmpm === p ? 'active' : ''}`}
              onClick={() => handleItemClick(sPeriodsRef, i)}
              style={{ fontSize: sAmpm === p ? '1.1rem' : '0.85rem' }}
            >
              {p}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        {/* Separator / arrow */}
        <div style={{
          fontSize: '0.8rem',
          fontWeight: '700',
          color: 'var(--muted)',
          padding: '0 0.75rem',
          zIndex: 10,
          background: 'rgba(255, 255, 255, 0.02)',
          borderLeft: '1px dashed var(--border)',
          borderRight: '1px dashed var(--border)',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          ➔
        </div>

        {/* ==================== END TIME ==================== */}
        {/* Hours */}
        <div
          ref={eHoursRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(eHoursRef, hoursList, setEHour)}
        >
          <div className="scroll-picker-padding" />
          {hoursList.map((h, i) => (
            <div
              key={`eh-${h}`}
              className={`scroll-picker-item ${eHour === h ? 'active' : ''}`}
              onClick={() => handleItemClick(eHoursRef, i)}
            >
              {h}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        <div className="picker-colon">:</div>

        {/* Minutes */}
        <div
          ref={eMinutesRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(eMinutesRef, minutesList, setEMinute)}
        >
          <div className="scroll-picker-padding" />
          {minutesList.map((m, i) => (
            <div
              key={`em-${m}`}
              className={`scroll-picker-item ${eMinute === m ? 'active' : ''}`}
              onClick={() => handleItemClick(eMinutesRef, i)}
            >
              {String(m).padStart(2, '0')}
            </div>
          ))}
          <div className="scroll-picker-padding" />
        </div>

        {/* AM/PM */}
        <div
          ref={ePeriodsRef}
          className="scroll-picker-column"
          onScroll={() => handleScroll(ePeriodsRef, periodsList, setEAmpm)}
          style={{ maxWidth: '35px' }}
        >
          <div className="scroll-picker-padding" />
          {periodsList.map((p, i) => (
            <div
              key={`ep-${p}`}
              className={`scroll-picker-item ${eAmpm === p ? 'active' : ''}`}
              onClick={() => handleItemClick(ePeriodsRef, i)}
              style={{ fontSize: eAmpm === p ? '1.1rem' : '0.85rem' }}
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
