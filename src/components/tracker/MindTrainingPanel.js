'use client'

import { useState, useEffect, useMemo } from 'react'
import { Check, Flame, Wind, Hash, Ban, Zap, Plus, X } from 'lucide-react'

const TECHNIQUES = [
  {
    key:   'calm_down',
    label: 'Calm Down',
    icon:  Wind,
    color: '#06b6d4',
    desc:  'Breathing & relaxation technique to quiet mental noise',
    type:  'exercise'
  },
  {
    key:   'number_recall',
    label: 'Number Recall',
    icon:  Hash,
    color: '#8b5cf6',
    desc:  'Memory training — recall number sequences to sharpen focus',
    type:  'exercise'
  },
  {
    key:   'quit_smoking',
    label: 'Quit Smoking',
    icon:  Ban,
    color: '#ef4444',
    desc:  'Stay clean from nicotine today',
    type:  'habit'
  },
  {
    key:   'quit_addiction',
    label: 'Quit Addiction',
    icon:  Zap,
    color: '#f59e0b',
    desc:  'No easy dopamine (Youtube/Reels/Gaming)',
    type:  'habit'
  }
]

export default function MindTrainingPanel({ todayString, entries: rawEntries, onUpdate, loading }) {
  const [newGoal, setNewGoal] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  // Deduplicate entries by normalized technique name to prevent UI flicker
  const entries = useMemo(() => {
    const map = {}
    rawEntries.forEach(e => {
      const key = e.technique?.toLowerCase().replace(/\s+/g, '_')
      if (!key) return
      // Prefer entries that are 'done' if there's a conflict
      if (!map[key] || (!map[key].done && e.done)) {
        map[key] = { ...e, technique: key }
      }
    })
    return Object.values(map)
  }, [rawEntries])

  const handleAddGoal = () => {
    const name = newGoal.trim()
    if (!name) return
    // Normalize custom goal name to key format if it matches a default label
    const normalizedKey = name.toLowerCase().replace(/\s+/g, '_')
    onUpdate(normalizedKey, { done: false })
    setNewGoal('')
    setShowAdd(false)
  }

  const getEntry = (key) =>
    entries.find((e) => e.technique?.toLowerCase().replace(/\s+/g, '_') === key) || 
    { technique: key, done: false, streak: 0, score: 0, duration: '', punishment: null }

  return (
    <div className="mind-panel">
      <div className="mind-panel-title">
        🧠 Self-Improvement & Habits
        <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 400, marginLeft: 'auto' }}>
          strikethrough your addictions
        </span>
      </div>

      {/* Render techniques immediately (Static) */}
      {TECHNIQUES.map(({ key, label, icon: Icon, color, desc, type }) => {
        const entry = getEntry(key)
        return (
          <MindItem
            key={`default-${key}`}
            label={label}
            icon={Icon}
            color={color}
            desc={desc}
            type={type}
            entry={entry}
            onUpdate={(p) => onUpdate(key, p)}
          />
        )
      })}

      {/* Custom Goals (Filtered to avoid duplicates with defaults) */}
      {!loading && entries
        .filter(e => e && e.technique && !TECHNIQUES.some(t => t.key === e.technique))
        .map(entry => (
        <MindItem
          key={`custom-${entry.technique}`}
          label={entry.technique?.replace(/_/g, ' ') || 'Goal'}
          icon={Zap}
          color="#a855f7"
          desc="Custom self-improvement goal"
          type="habit"
          entry={entry}
          onUpdate={(p) => onUpdate(entry.technique, p)}
          onDelete={() => onUpdate(entry.technique, { delete: true })}
        />
      ))}

      <div style={{ marginTop: '1rem' }}>
        {showAdd ? (
          <div style={{ display: 'flex', gap: '0.5rem', animation: 'fadeIn 0.2s' }}>
            <input
              className="modal-input"
              style={{ marginBottom: 0, padding: '0.5rem' }}
              placeholder="Enter new goal (e.g. No Sugar)"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
              autoFocus
            />
            <button className="btn btn-primary" style={{ flex: '0 0 auto', width: 'auto', padding: '0 1rem' }} onClick={handleAddGoal}>Add</button>
            <button className="btn btn-ghost" style={{ flex: '0 0 auto', width: 'auto', padding: '0 0.5rem' }} onClick={() => setShowAdd(false)}><X size={16}/></button>
          </div>
        ) : (
          <button
            className="btn btn-ghost"
            style={{ width: '100%', borderStyle: 'dashed', opacity: 0.6 }}
            onClick={() => setShowAdd(true)}
          >
            <Plus size={14} style={{ marginRight: '0.5rem' }} />
            Add New Self-Improvement Goal
          </button>
        )}
      </div>
    </div>
  )
}

function MindItem({ label, icon: Icon, color, desc, type, entry, onUpdate, onDelete }) {
  return (
    <div className={`mind-item${entry.done ? ' done-item' : ''}`} style={entry.punishment ? { borderColor: 'var(--danger)', background: 'rgba(239,68,68,0.05)' } : {}}>
      <button
        className={`block-check${entry.done ? ' checked' : ''}`}
        onClick={() => onUpdate({ done: !entry.done })}
      >
        {entry.done && <Check size={14} color="#fff" strokeWidth={3} />}
      </button>

      <div className="mind-info">
        <div className="mind-name" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Icon size={16} color={color} />
          <span style={{ flex: 1 }}>{label}</span>
          {onDelete && (
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="delete-habit-btn"
              style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', opacity: 0.4, transition: 'opacity 0.2s' }}
              onMouseOver={(e) => e.currentTarget.style.opacity = 1}
              onMouseOut={(e) => e.currentTarget.style.opacity = 0.4}
              title="Remove goal"
            >
              <X size={14} />
            </button>
          )}
          {entry.done && <span style={{ color: 'var(--success)', fontSize: '0.75rem', marginLeft: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}><Check size={12} /> COMPLETED</span>}
        </div>
        <div className="mind-meta">{desc}</div>
        
        <div className="mind-score-bar">
          <div
            className="mind-score-fill"
            style={{ width: `${entry.score || 0}%`, background: type === 'habit' ? 'linear-gradient(90deg, #ef4444, #10b981)' : undefined }}
          />
        </div>
        <div className="mind-meta" style={{ marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          {entry.streak > 0 ? (
            <>
              <Flame size={12} color="var(--warning)" />
              {entry.streak}-day streak · Score {entry.score}/100
            </>
          ) : type === 'habit' ? 'Break the cycle today' : 'Start your streak today'}
        </div>

        {entry.punishment && (
          <div className="punishment-alert" style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px' }}>
            <div style={{ color: 'var(--danger)', fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.25rem' }}>⚖️ Punishment for Relapse</div>
            <div style={{ color: 'var(--text)', fontSize: '0.85rem', fontWeight: 600 }}>{entry.punishment}</div>
          </div>
        )}
      </div>

      {type === 'exercise' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
          <input
            className="mind-duration"
            type="number"
            min="1"
            max="120"
            placeholder="min"
            value={entry.duration || ''}
            onChange={(e) => onUpdate({ duration: Number(e.target.value) || null })}
          />
          <span style={{ fontSize: '0.65rem', color: 'var(--muted)' }}>mins</span>
        </div>
      )}
    </div>
  )
}
