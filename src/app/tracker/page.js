import { format } from 'date-fns'
import ScheduleList from '@/components/tracker/ScheduleList'
import PageAnimate from '@/components/PageAnimate'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Tracker | FlowTrack',
  description: 'Your daily schedule — track every block of your day.',
}

export default async function TrackerPage() {
  const today = new Date()

  const greeting = () => {
    const h = today.getHours()
    if (h < 12) return 'Good morning 🌅'
    if (h < 17) return 'Good afternoon ☀️'
    if (h < 20) return 'Good evening 🌆'
    return 'Good night 🌙'
  }

  return (
    <PageAnimate>
      <main className="page" style={{ maxWidth: '1200px' }}>
        <div className="page-header" style={{ marginBottom: '1.5rem' }}>
          <h1 className="page-title">{greeting()}</h1>
          <p className="page-sub">
            {format(today, 'EEEE, MMMM d, yyyy')} · Schedule and track slots dynamically
          </p>
        </div>

        <ScheduleList
          todayString={format(today, 'yyyy-MM-dd')}
        />
      </main>
    </PageAnimate>
  )
}
