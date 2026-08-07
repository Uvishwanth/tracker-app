'use client'

import { memo } from 'react'
import { Pin, PinOff, Trash2, Edit2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const COLOR_BORDER = {
  slate:  'rgba(51,65,85,0.8)',
  indigo: 'rgba(67,56,202,0.5)',
  rose:   'rgba(190,18,60,0.5)',
  amber:  'rgba(180,83,9,0.5)',
  teal:   'rgba(15,118,110,0.5)',
  violet: 'rgba(124,58,237,0.5)',
}

function NoteCard({ note, onPin, onEdit, onDelete }) {
  const timeAgo = formatDistanceToNow(new Date(note.updatedAt), { addSuffix: true })

  return (
    <div
      id={`note-${note.id}`}
      className={`note-card note-${note.color}${note.pinned ? ' pinned' : ''}`}
      style={{ borderColor: COLOR_BORDER[note.color] || 'var(--border)' }}
      onClick={() => onEdit(note)}
    >
      {note.pinned && (
        <div style={{ position: 'absolute', top: 10, right: 10, color: 'var(--primary-lt)', opacity: 0.8 }}>
          <Pin size={13} />
        </div>
      )}

      {note.title && <div className="note-title">{note.title}</div>}
      <div className="note-body" style={{ maxHeight: 150, overflow: 'hidden' }}>
        {note.body}
      </div>

      <div className="note-footer" onClick={(e) => e.stopPropagation()}>
        <span className="note-time" style={{ fontSize: '0.7rem' }}>{timeAgo}</span>
        
        <div className="note-actions">
          <button
            id={`note-pin-${note.id}`}
            className="icon-btn"
            title={note.pinned ? 'Unpin' : 'Pin'}
            onClick={() => onPin(note.id, !note.pinned)}
          >
            {note.pinned ? <PinOff size={13} /> : <Pin size={13} />}
          </button>
          <button
            id={`note-edit-${note.id}`}
            className="icon-btn"
            title="Edit"
            onClick={() => onEdit(note)}
          >
            <Edit2 size={13} />
          </button>
          <button
            id={`note-delete-${note.id}`}
            className="icon-btn"
            title="Delete"
            style={{ color: 'var(--danger)' }}
            onClick={() => onDelete(note.id)}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default memo(NoteCard)
