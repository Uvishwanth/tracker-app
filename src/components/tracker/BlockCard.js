'use client'

import { memo } from 'react'
import { Check } from 'lucide-react'
import BlockTimer from './BlockTimer'

const CATEGORY_LABELS = {
  morning: 'Morning',
  work:    'Work',
  break:   'Break',
  flex:    'Flex',
  mind:    'Mind',
  evening: 'Evening',
}

function BlockCard({ block, log, savingStatus, onToggle, onTaskNote, onFlexChoice }) {
  const isCompleted = log?.completed || false
  const isDisplaced = log?.displaced || false
  const taskNote    = log?.taskNote || ''
  const flexChoice  = log?.flexChoice || ''

  return (
    <div className={`block-card${isCompleted ? ' done' : ''}${isDisplaced ? ' displaced' : ''}`}>
      {/* Time */}
      <div className="block-time">
        {block.startTime} – {block.endTime}
      </div>

      {/* Info */}
      <div className="block-info">
        <div className="block-label">
          {block.label}
          {isDisplaced && (
            <span style={{ fontSize: '0.72rem', color: 'var(--warning)', marginLeft: '0.5rem' }}>
              ⚡ replaced by: {log.displacedBy}
            </span>
          )}
        </div>
        <span className={`cat-badge cat-${block.category}`}>
          {CATEGORY_LABELS[block.category] || block.category}
        </span>

        {/* Assignable work blocks */}
        {block.isAssignable && !isDisplaced && (
          <div className="task-input-wrapper">
            <input
              className="block-task-input"
              placeholder="What's the task for this slot?"
              value={taskNote}
              onChange={(e) => onTaskNote(block.id, e.target.value)}
              onBlur={(e) => onTaskNote(block.id, e.target.value, true)}
            />
            <button 
              className={`task-save-btn ${savingStatus || ''}`} 
              onClick={() => onTaskNote(block.id, taskNote, true)}
              disabled={savingStatus === 'saving'}
              title="Save task"
            >
              {savingStatus === 'saved' ? <Check size={14} strokeWidth={4} /> : <Check size={14} strokeWidth={3} />}
            </button>
          </div>
        )}

        {/* Dynamic Flex choices */}
        {block.isFlexible && !isDisplaced && (
          <div className="flex-toggle">
            {(block.flexOptions || (block.order === 11 ? 'Marketing & Sales Learning,Business Breakdown,Self-Improvement Research' : 'Park Walk,Client Call')).split(',').map((opt) => (
              <button
                key={opt}
                id={`flex-${block.id}-${opt.trim().replace(/\s+/g, '-').toLowerCase()}`}
                className={`flex-btn${flexChoice === opt.trim() ? ' selected' : ''}`}
                onClick={() => onFlexChoice(block.id, opt.trim())}
              >
                {opt.trim()}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Checkbox */}
      {!isDisplaced && (
        <button
          id={`check-${block.id}`}
          className={`block-check${isCompleted ? ' checked' : ''}`}
          onClick={() => onToggle(block.id, !isCompleted)}
          aria-label={isCompleted ? 'Mark incomplete' : 'Mark complete'}
        >
          {isCompleted && <Check size={14} color="#fff" strokeWidth={3} />}
        </button>
      )}
    </div>
  )
}

export default memo(BlockCard)
