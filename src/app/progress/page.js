import prisma from '@/lib/prisma'
import ScheduleList from '@/components/tracker/ScheduleList'
import PageAnimate from '@/components/PageAnimate'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Progress | FlowTrack',
  description: 'Monthly matrix — track your day-by-day consistency.',
}

export default async function ProgressPage() {
  const now          = new Date()
  const currentYear  = now.getFullYear()
  const currentMonth = now.getMonth()
  const todayString  = format(now, 'yyyy-MM-dd')

  const blocks = await prisma.scheduleBlock.findMany({ orderBy: { order: 'asc' } })

  return (
    <PageAnimate>
      <main className="page" style={{ maxWidth: '1400px' }}>
        <div className="page-header">
          <h1 className="page-title">{format(now, 'MMMM yyyy')} Progress</h1>
          <p className="page-sub">Monthly consistency matrix & task history review</p>
        </div>

        <ScheduleList 
          initialBlocks={JSON.parse(JSON.stringify(blocks))}
          todayString={todayString}
          month={currentMonth}
          year={currentYear}
          initialView="matrix"
        />

        <footer style={{ marginTop: '4rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.85rem' }}>
          Built for personal growth · {format(now, 'yyyy')}
        </footer>
      </main>
    </PageAnimate>
  )
}
