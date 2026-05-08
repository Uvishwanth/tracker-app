'use client'

import { memo } from 'react'

function StatCard({ label, value, sub, accent, icon: Icon }) {
  const displayValue = value === undefined || value === null ? '0' : value
  const displaySub = sub || ''

  return (
    <div className="stat-card" style={accent ? { borderColor: `${accent}33` } : {}}>
      <span className="stat-label">{label}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginTop: '0.25rem' }}>
        <span className="stat-value" style={accent ? { color: accent } : {}}>{displayValue}</span>
        {Icon && <Icon size={20} style={{ color: accent, opacity: 0.8 }} />}
      </div>
      <span className="stat-sub">{displaySub}</span>
    </div>
  )
}

export default memo(StatCard)
