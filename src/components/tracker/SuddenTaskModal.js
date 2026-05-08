'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

export default function SuddenTaskModal({ blocks, onSave, onClose }) {
  const [taskName, setTaskName]         = useState('')
  const [replacedBlockId, setReplaced]  = useState('')
  const [duration, setDuration]         = useState('')
  const [saving, setSaving]             = useState(false)

  const handleSave = async () => {
    if (!taskName.trim()) return
    setSaving(true)
    await onSave({ taskName: taskName.trim(), replacedBlockId: replacedBlockId || null, duration: duration ? Number(duration) : null })
    setSaving(false)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2 style={{ margin: 0 }}>⚡ Capture Sudden Task</h2>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <label className="modal-label">Task Name</label>
        <input
          id="sudden-task-name"
          className="modal-input"
          placeholder="What came up?"
          value={taskName}
          onChange={(e) => setTaskName(e.target.value)}
          autoFocus
        />

        <label className="modal-label">Which slot did it replace? (optional)</label>
        <select
          id="sudden-task-slot"
          className="modal-select"
          value={replacedBlockId}
          onChange={(e) => setReplaced(e.target.value)}
        >
          <option value="">— None / Not sure</option>
          {blocks.map((b) => (
            <option key={b.id} value={b.id}>
              {b.startTime}–{b.endTime} · {b.label}
            </option>
          ))}
        </select>

        <label className="modal-label">Duration (minutes, optional)</label>
        <input
          id="sudden-task-duration"
          className="modal-input"
          type="number"
          min="1"
          placeholder="e.g. 30"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />

        <div className="btn-row">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            id="sudden-task-save"
            onClick={handleSave}
            disabled={!taskName.trim() || saving}
          >
            {saving ? 'Saving…' : 'Log Task'}
          </button>
        </div>
      </div>
    </div>
  )
}
