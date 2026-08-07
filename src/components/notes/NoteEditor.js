'use client'

import { useState, useRef } from 'react'
import { X, Bold, Italic, Underline, List } from 'lucide-react'

const COLORS = ['slate', 'indigo', 'rose', 'amber', 'teal', 'violet']

export default function NoteEditor({ note, onSave, onClose }) {
  const isNew = !note?.id
  const [title, setTitle] = useState(note?.title || '')
  const [body, setBody] = useState(note?.body || '')
  const [color, setColor] = useState(note?.color || 'slate')
  const [column, setColumn] = useState(note?.column || 'Board 1')

  // Formatting simulation states
  const [isBold, setIsBold] = useState(false)
  const [isItalic, setIsItalic] = useState(false)
  const [isUnderline, setIsUnderline] = useState(false)

  // Save only when closing the editor, keeping the background clean
  const handleClose = () => {
    if (title.trim() || body.trim()) {
      onSave({
        title: title.trim() || null,
        body: body.trim(),
        color,
        column,
      })
    }
    onClose()
  }

  // Simple rich-text simulation helper
  const applyFormat = (formatType) => {
    if (formatType === 'bold') {
      setIsBold(!isBold)
      setBody(prev => prev + ' **bold text** ')
    }
    if (formatType === 'italic') {
      setIsItalic(!isItalic)
      setBody(prev => prev + ' *italic text* ')
    }
    if (formatType === 'underline') {
      setIsUnderline(!isUnderline)
      setBody(prev => prev + ' __underlined text__ ')
    }
    if (formatType === 'list') {
      setBody(prev => prev + '\n- ')
    }
  }

  return (
    <>
      <div className="note-editor-overlay" onClick={handleClose} />
      <div className="note-editor-drawer">
        <div className="note-editor-header">
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: '700' }}>
              {isNew ? 'New Note' : 'Editing Note'}
            </span>
          </div>
          <button className="icon-btn" onClick={handleClose}><X size={18} /></button>
        </div>

        <div className={`note-editor-body note-${color}`}>
          <input
            id="note-title-input"
            className="modal-input"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{
              fontSize: '1.25rem',
              fontWeight: '700',
              background: 'transparent',
              border: 'none',
              color: 'var(--text)',
              outline: 'none',
              width: '100%',
              marginBottom: '0.5rem',
              borderBottom: '1px solid rgba(255,255,255,0.05)'
            }}
          />

          <textarea
            id="note-body-input"
            className="modal-textarea"
            placeholder="Take a note…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            autoFocus={isNew}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--text)',
              outline: 'none',
              resize: 'none',
              fontSize: '0.95rem',
              lineHeight: '1.6',
              fontWeight: isBold ? '700' : '400',
              fontStyle: isItalic ? 'italic' : 'normal',
              textDecoration: isUnderline ? 'underline' : 'none'
            }}
          />
        </div>

        {/* Toolbar at the bottom */}
        <div className="note-editor-toolbar">
          {/* Formatting buttons */}
          <div className="toolbar-formatting">
            <button
              className={`toolbar-btn ${isBold ? 'active' : ''}`}
              title="Bold"
              onClick={() => applyFormat('bold')}
            >
              <Bold size={14} />
            </button>
            <button
              className={`toolbar-btn ${isItalic ? 'active' : ''}`}
              title="Italic"
              onClick={() => applyFormat('italic')}
            >
              <Italic size={14} />
            </button>
            <button
              className={`toolbar-btn ${isUnderline ? 'active' : ''}`}
              title="Underline"
              onClick={() => applyFormat('underline')}
            >
              <Underline size={14} />
            </button>
            <button
              className="toolbar-btn"
              title="Bullet List"
              onClick={() => applyFormat('list')}
            >
              <List size={14} />
            </button>
          </div>

          {/* Color Selector */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: '600' }}>Color Preference</span>
            <div className="color-picker" style={{ margin: 0 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  id={`color-${c}`}
                  className={`color-swatch swatch-${c}${color === c ? ' active' : ''}`}
                  onClick={() => setColor(c)}
                  title={c}
                  style={{ width: '20px', height: '20px' }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
