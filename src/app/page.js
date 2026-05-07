import { getMonthlyProgress } from './actions'
import TrackerGrid from '@/components/TrackerGrid'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() // 0-indexed

  const initialDays = await getMonthlyProgress(currentYear, currentMonth)

  return (
    <main>
      <header>
        <h1>{format(now, 'MMMM yyyy')}</h1>
        <p className="subtitle">Track your daily consistency and crush your goals.</p>
      </header>

      <TrackerGrid initialDays={JSON.parse(JSON.stringify(initialDays))} />

      <footer style={{ marginTop: '4rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.9rem' }}>
        <p>Built for personal growth • {format(now, 'yyyy')}</p>
      </footer>
    </main>
  )
}
