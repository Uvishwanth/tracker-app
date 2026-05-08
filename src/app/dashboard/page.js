'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import StatCard from '@/components/dashboard/StatCard'
import PageAnimate from '@/components/PageAnimate'
import { Flame, Target, Zap, Activity } from 'lucide-react'

// Dynamic imports — no SSR for recharts
const WeeklyBarChart  = dynamic(() => import('@/components/dashboard/WeeklyBarChart'),  { ssr: false, loading: () => <ChartSkeleton /> })
const CategoryDonut   = dynamic(() => import('@/components/dashboard/CategoryDonut'),   { ssr: false, loading: () => <ChartSkeleton /> })
const StreakLine       = dynamic(() => import('@/components/dashboard/StreakLine'),      { ssr: false, loading: () => <ChartSkeleton /> })
const MindScoreChart  = dynamic(() => import('@/components/dashboard/MindScoreChart'),  { ssr: false, loading: () => <ChartSkeleton /> })

function ChartSkeleton() {
  return <div style={{ height: 180, background: 'rgba(255,255,255,0.03)', borderRadius: 8, animation: 'pulse 1.5s ease infinite' }} />
}

export default function DashboardPage() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  const s = data?.stats || {}

  return (
    <PageAnimate>
      <main className="page">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Your performance at a glance — see where to improve</p>
        </div>

        {/* Stat Cards */}
        <div className="stat-grid">
          <StatCard
            label="Today's Completion"
            value={loading ? null : `${s.todayPercent ?? 0}%`}
            sub="of schedule blocks done"
            accent="#6366f1"
            icon={Target}
          />
          <StatCard
            label="Week Average"
            value={loading ? null : `${s.weekAvg ?? 0}%`}
            sub="last 7 days"
            accent="#10b981"
            icon={Activity}
          />
          <StatCard
            label="Current Streak"
            value={loading ? null : `${s.currentStreak ?? 0} days`}
            sub="≥50% blocks completed"
            accent="#f59e0b"
            icon={Flame}
          />
          <StatCard
            label="Total Blocks Done"
            value={loading ? null : s.totalDone}
            sub="all time"
            accent="#06b6d4"
            icon={Zap}
          />
        </div>

        {/* Row 1: Weekly + Donut */}
        <div className="charts-grid">
          <div className="chart-card">
            <div className="chart-title">Weekly Completion</div>
            <WeeklyBarChart data={data?.weeklyCompletion || []} />
          </div>
          <div className="chart-card">
            <div className="chart-title">Category Distribution (7 days)</div>
            <CategoryDonut data={data?.categoryDistribution || []} />
          </div>
        </div>

        {/* Row 2: Streak + Mind */}
        <div className="charts-grid">
          <div className="chart-card">
            <div className="chart-title">30-Day Consistency Trend</div>
            <StreakLine data={data?.monthlyTrend || []} />
          </div>
          <div className="chart-card">
            <div className="chart-title">Mental Training Scores</div>
            {data?.mindScores?.length ? (
              <MindScoreChart data={data.mindScores} />
            ) : (
              <div style={{ color: 'var(--muted)', fontSize: '0.85rem', paddingTop: '2rem', textAlign: 'center' }}>
                Complete mind training sessions to see scores
              </div>
            )}
            <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
              Score = streak × 15, capped at 100
            </div>
          </div>
        </div>
      </main>
    </PageAnimate>
  )
}
