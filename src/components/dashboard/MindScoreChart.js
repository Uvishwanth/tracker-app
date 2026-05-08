'use client'

import { memo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts'

const COLORS = { 
  'Calm Down': '#06b6d4', 
  'Number Recall': '#6366f1',
  'Quit Smoking': '#ef4444',
  'Quit Addiction': '#f59e0b'
}

function MindScoreChart({ data }) {
  if (!data?.length) return null
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }} barSize={22}>
        <XAxis type="number" domain={[0, 100]} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="technique" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} width={110} />
        <Tooltip
          formatter={(v, n, p) => [`Score: ${v}/100 (${p.payload.streak}-day streak)`, '']}
          contentStyle={{ background: '#0f0f1c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
          labelStyle={{ display: 'none' }}
        />
        <Bar dataKey="score" radius={[0, 6, 6, 0]} isAnimationActive={false}>
          {data.map((entry, i) => (
            <Cell key={i} fill={COLORS[entry.technique] || '#6366f1'} />
          ))}
          <LabelList dataKey="score" position="right" formatter={(v) => `${v}%`} style={{ fill: '#94a3b8', fontSize: 11 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default memo(MindScoreChart)
