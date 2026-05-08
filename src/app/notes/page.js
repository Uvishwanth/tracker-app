'use client'

import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import NoteCard   from '@/components/notes/NoteCard'
import NoteEditor from '@/components/notes/NoteEditor'
import PageAnimate from '@/components/PageAnimate'

export default function NotesPage() {
  const [notes,       setNotes]       = useState([])
  const [loading,     setLoading]     = useState(true)
  const [editingNote, setEditingNote] = useState(null)   // null = closed, {} = new, note = editing
  const [showEditor,  setShowEditor]  = useState(false)

  const fetchNotes = () =>
    fetch('/api/notes')
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setNotes(d) })
      .finally(() => setLoading(false))

  useEffect(() => { fetchNotes() }, [])

  const openNew  = () => { setEditingNote({}); setShowEditor(true) }
  const openEdit = (note) => { setEditingNote(note); setShowEditor(true) }
  const close    = () => { setShowEditor(false); setEditingNote(null) }

  const handleSave = async (data) => {
    if (editingNote?.id) {
      // update
      await fetch(`/api/notes/${editingNote.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
    } else {
      // create
      await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
    }
    close()
    fetchNotes()
  }

  const handlePin = async (id, pinned) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned } : n)))
    await fetch(`/api/notes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned }),
    })
    fetchNotes()
  }

  const handleDelete = async (id) => {
    setNotes((prev) => prev.filter((n) => n.id !== id))
    await fetch(`/api/notes/${id}`, { method: 'DELETE' })
  }

  return (
    <PageAnimate>
      <main className="page">
        <div className="notes-toolbar">
          <div>
            <h1 className="page-title" style={{ marginBottom: '0.15rem' }}>Notes</h1>
            <p className="page-sub">Quick captures · ideas · reminders</p>
          </div>
          <button id="btn-new-note" className="fab" style={{ position: 'static', boxShadow: 'none' }} onClick={openNew}>
            <Plus size={16} />
            New Note
          </button>
        </div>

        {loading ? (
          <div style={{ color: 'var(--muted)', textAlign: 'center', padding: '4rem' }}>Loading notes…</div>
        ) : notes.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>📝</p>
            <p>No notes yet. Click <strong>+ New Note</strong> to start.</p>
          </div>
        ) : (
          <div className="notes-masonry">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onPin={handlePin}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}

        {showEditor && (
          <NoteEditor note={editingNote} onSave={handleSave} onClose={close} />
        )}
      </main>
    </PageAnimate>
  )
}
