'use client'

import { memo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const COLORS = {
  morning: '#f59e0b',
  work:    '#6366f1',
  break:   '#10b981',
  flex:    '#8b5cf6',
  mind:    '#06b6d4',
  evening: '#64748b',
}

const LABELS = {
  morning: 'Morning', work: 'Work', break: 'Break',
  flex: 'Flex', mind: 'Mind', evening: 'Evening',
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#0f0f1c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '0.6rem 0.9rem' }}>
      <p style={{ fontSize: '0.85rem', color: '#f1f5f9', fontWeight: 600 }}>
        {LABELS[payload[0].name] || payload[0].name}: {payload[0].value}
      </p>
    </div>
  )
}

function CategoryDonut({ data }) {
  if (!data?.length) {
    return <div style={{ color: 'var(--muted)', fontSize: '0.85rem', paddingTop: '2rem', textAlign: 'center' }}>No data yet</div>
  }

  const formatted = data.map((d) => ({ ...d, label: LABELS[d.category] || d.category }))

  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie
          data={formatted}
          dataKey="count"
          nameKey="category"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={78}
          paddingAngle={3}
          isAnimationActive={false}
        >
          {formatted.map((entry, i) => (
            <Cell key={i} fill={COLORS[entry.category] || '#475569'} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(value) => <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>{LABELS[value] || value}</span>}
          iconSize={8}
          iconType="circle"
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

export default memo(CategoryDonut)
