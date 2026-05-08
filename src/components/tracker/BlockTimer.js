'use client'

import { useState, useEffect, useCallback, memo } from 'react'
import { Play, Pause, RotateCcw, Clock } from 'lucide-react'

function BlockTimer({ initialMinutes = 30 }) {
  const [timeLeft,  setTimeLeft]  = useState(initialMinutes * 60)
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    let interval = null
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      setIsRunning(false)
    }
    return () => clearInterval(interval)
  }, [isRunning, timeLeft])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const toggle = () => setIsRunning(!isRunning)
  const reset  = () => { setIsRunning(false); setTimeLeft(initialMinutes * 60) }

  return (
    <div className="block-timer">
      <div className="timer-display">
        <Clock size={14} style={{ opacity: 0.6 }} />
        <span>{formatTime(timeLeft)}</span>
      </div>
      <div className="timer-controls">
        <button className="timer-btn" onClick={toggle} title={isRunning ? 'Pause' : 'Start'}>
          {isRunning ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button className="timer-btn" onClick={reset} title="Reset">
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  )
}

export default memo(BlockTimer)
