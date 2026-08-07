'use client'

import { useState, useEffect, useLayoutEffect } from 'react'
import { Plus, Kanban, Sparkles } from 'lucide-react'
import NoteCard from '@/components/notes/NoteCard'
import NoteEditor from '@/components/notes/NoteEditor'
import PageAnimate from '@/components/PageAnimate'

export default function NotesPage() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingNote, setEditingNote] = useState(null) // null = closed, {} = new, note = editing
  const [showEditor, setShowEditor] = useState(false)

  // Dragging states
  const [draggingNoteId, setDraggingNoteId] = useState(null)
  const [prevRects, setPrevRects] = useState({})

  const fetchNotes = () =>
    fetch('/api/notes')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) {
          setNotes(d)
        }
      })
      .finally(() => setLoading(false))

  useEffect(() => {
    fetchNotes()
  }, [])

  // FLIP (First, Last, Invert, Play) Layout Animation for fluid transitions
  useLayoutEffect(() => {
    if (Object.keys(prevRects).length === 0) return

    notes.forEach((note) => {
      const el = document.getElementById(`note-container-${note.id}`)
      const first = prevRects[note.id]
      if (el && first) {
        const last = el.getBoundingClientRect()
        const dx = first.left - last.left
        const dy = first.top - last.top

        if (dx !== 0 || dy !== 0) {
          // Invert: position element back to "First" coordinates
          el.style.transform = `translate(${dx}px, ${dy}px)`
          el.style.transition = 'none'

          // Play: animate back to "Last" coordinates smoothly
          requestAnimationFrame(() => {
            el.style.transform = ''
            el.style.transition = 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)'
          })
        }
      }
    })

    // Clear rects to prevent loop
    setPrevRects({})
  }, [notes])

  const openNew = () => {
    setEditingNote({})
    setShowEditor(true)
  }
  const openEdit = (note) => {
    setEditingNote(note)
    setShowEditor(true)
  }
  const close = () => {
    setShowEditor(false)
    setEditingNote(null)
    fetchNotes()
  }

  const handleSave = async (data) => {
    if (editingNote?.id) {
      // update
      const res = await fetch(`/api/notes/${editingNote.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        const saved = await res.json()
        setEditingNote(saved) // Sync ID to prevent creating duplicate note cards on auto-save
      }
    } else {
      // create
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        const saved = await res.json()
        setEditingNote(saved) // Sync newly created ID to prevent duplicates
      }
    }
    fetchNotes()
  }

  const handlePin = async (id, pinned) => {
    // Capture layout rects for smooth transition
    captureRects()

    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned } : n)))
    await fetch(`/api/notes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned }),
    })
    fetchNotes()
  }

  const handleDelete = async (id) => {
    captureRects()
    setNotes((prev) => prev.filter((n) => n.id !== id))
    await fetch(`/api/notes/${id}`, { method: 'DELETE' })
  }

  // Bounding rect positions capture helper
  const captureRects = () => {
    const rects = {}
    notes.forEach((n) => {
      const el = document.getElementById(`note-container-${n.id}`)
      if (el) {
        rects[n.id] = el.getBoundingClientRect()
      }
    })
    setPrevRects(rects)
  }

  // Google Keep Drag & Drop Reordering (slide as you drag)
  const handleDragStart = (e, noteId) => {
    setDraggingNoteId(noteId)
    e.dataTransfer.effectAllowed = 'move'
    
    // Set a transparent drag image so only our customized styles show
    const img = new Image()
    img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
    e.dataTransfer.setDragImage(img, 0, 0)
  }

  const handleDragEnter = (e, targetId) => {
    e.preventDefault()
    if (!draggingNoteId || draggingNoteId === targetId) return

    const draggedIdx = notes.findIndex((n) => n.id === draggingNoteId)
    const targetIdx = notes.findIndex((n) => n.id === targetId)
    if (draggedIdx === -1 || targetIdx === -1) return

    const draggedNote = notes[draggedIdx]
    const targetNote = notes[targetIdx]

    // Capture bounding rects before state update
    captureRects()

    const reorderedNotes = [...notes]
    const [removed] = reorderedNotes.splice(draggedIdx, 1)

    // Match pinned status of target board area automatically
    if (removed.pinned !== targetNote.pinned) {
      removed.pinned = targetNote.pinned
      fetch(`/api/notes/${draggingNoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: targetNote.pinned }),
      })
    }

    reorderedNotes.splice(targetIdx, 0, removed)
    setNotes(reorderedNotes)
  }

  const handleDragEnd = async () => {
    setDraggingNoteId(null)
    
    // Save final index order sequence back to DB
    await fetch('/api/notes/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: notes.map((n) => n.id) }),
    })
    fetchNotes()
  }

  const pinnedNotes = notes.filter((n) => n.pinned)
  const otherNotes = notes.filter((n) => !n.pinned)

  return (
    <PageAnimate>
      <main className="page" style={{ maxWidth: '1440px' }}>
        <div className="notes-toolbar" style={{ marginBottom: '2rem' }}>
          <div>
            <h1 className="page-title" style={{ marginBottom: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Kanban size={24} style={{ color: 'var(--primary-lt)' }} /> Quick Notes
            </h1>
            <p className="page-sub">Pin important notes and drag cards to reorder them freely</p>
          </div>
        </div>

        {loading ? (
          <div style={{ color: 'var(--muted)', textAlign: 'center', padding: '4rem' }}>Loading notes…</div>
        ) : notes.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8rem 2rem', color: 'var(--muted)', gap: '0.5rem' }}>
            <Sparkles size={32} style={{ opacity: 0.3 }} />
            <span style={{ fontSize: '0.9rem' }}>No notes captured yet. Click "New Note" to get started!</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Pinned Notes Grid */}
            {pinnedNotes.length > 0 && (
              <div>
                <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: '700', letterSpacing: '1px', marginBottom: '0.75rem' }}>
                  Pinned
                </h2>
                <div className="keep-grid">
                  {pinnedNotes.map((note) => {
                    const isDragging = draggingNoteId === note.id
                    return (
                      <div
                        id={`note-container-${note.id}`}
                        key={note.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, note.id)}
                        onDragEnter={(e) => handleDragEnter(e, note.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDragEnd={handleDragEnd}
                        className={`keep-grid-item ${isDragging ? 'is-dragging' : ''}`}
                      >
                        <NoteCard
                          note={note}
                          onPin={handlePin}
                          onEdit={openEdit}
                          onDelete={handleDelete}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Other Notes Grid */}
            <div>
              {pinnedNotes.length > 0 && (
                <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: '700', letterSpacing: '1px', marginBottom: '0.75rem' }}>
                  Others
                </h2>
              )}
              {otherNotes.length === 0 ? (
                pinnedNotes.length > 0 && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontStyle: 'italic' }}>No other notes.</span>
                )
              ) : (
                <div className="keep-grid">
                  {otherNotes.map((note) => {
                    const isDragging = draggingNoteId === note.id
                    return (
                      <div
                        id={`note-container-${note.id}`}
                        key={note.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, note.id)}
                        onDragEnter={(e) => handleDragEnter(e, note.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDragEnd={handleDragEnd}
                        className={`keep-grid-item ${isDragging ? 'is-dragging' : ''}`}
                      >
                        <NoteCard
                          note={note}
                          onPin={handlePin}
                          onEdit={openEdit}
                          onDelete={handleDelete}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {showEditor && (
          <NoteEditor
            note={editingNote}
            onSave={handleSave}
            onClose={close}
          />
        )}

        {/* Floating Action Button (FAB) at Right Bottom */}
        <button
          id="btn-new-note"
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
          onClick={openNew}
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
      </main>
    </PageAnimate>
  )
}
