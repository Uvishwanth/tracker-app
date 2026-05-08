'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

const COLORS = ['slate', 'indigo', 'rose', 'amber', 'teal', 'violet']

export default function NoteEditor({ note, onSave, onClose }) {
  const isNew = !note?.id
  const [title,  setTitle]  = useState(note?.title  || '')
  const [body,   setBody]   = useState(note?.body   || '')
  const [color,  setColor]  = useState(note?.color  || 'slate')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!body.trim()) return
    setSaving(true)
    await onSave({ title: title.trim() || null, body: body.trim(), color })
    setSaving(false)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className={`modal note-${color}`}
        style={{ borderColor: 'rgba(255,255,255,0.15)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{isNew ? 'New Note' : 'Edit Note'}</h2>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <input
          id="note-title-input"
          className="modal-input"
          placeholder="Title (optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <textarea
          id="note-body-input"
          className="modal-textarea"
          placeholder="Take a note…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          autoFocus={isNew}
          rows={6}
        />

        {/* Color picker */}
        <div style={{ marginBottom: '1rem' }}>
          <label className="modal-label">Color</label>
          <div className="color-picker">
            {COLORS.map((c) => (
              <button
                key={c}
                id={`color-${c}`}
                className={`color-swatch swatch-${c}${color === c ? ' active' : ''}`}
                onClick={() => setColor(c)}
                title={c}
              />
            ))}
          </div>
        </div>

        <div className="btn-row">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            id="note-save-btn"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!body.trim() || saving}
          >
            {saving ? 'Saving…' : isNew ? 'Add Note' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
