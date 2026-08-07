'use client'

import { memo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div style={{ background: '#0f0f1c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '0.6rem 0.9rem' }}>
      <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: 2 }}>{label}</p>
      <p style={{ fontSize: '0.95rem', fontWeight: 700, color: '#818cf8', marginBottom: 4 }}>Completion: {item.percent}%</p>
      {item.scheduledProdHrs !== undefined && (
        <p style={{ fontSize: '0.8rem', color: 'var(--success)', margin: 0 }}>
          Productive: <strong>{item.completedProdHrs} / {item.scheduledProdHrs} hrs</strong>
        </p>
      )}
    </div>
  )
}

function WeeklyBarChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barSize={28}>
        <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Bar dataKey="percent" radius={[6, 6, 0, 0]} isAnimationActive={false}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.percent >= 80 ? '#10b981' : entry.percent >= 50 ? '#6366f1' : '#334155'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default memo(WeeklyBarChart)
