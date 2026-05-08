import { format } from 'date-fns'
import prisma from '@/lib/prisma'
import ScheduleList from '@/components/tracker/ScheduleList'
import PageAnimate from '@/components/PageAnimate'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Tracker | FlowTrack',
  description: 'Your daily schedule — track every block of your day.',
}

export default async function TrackerPage() {
  const today  = new Date()
  const blocks = await prisma.scheduleBlock.findMany({ 
    orderBy: { order: 'asc' }
  })

  const greeting = () => {
    const h = today.getHours()
    if (h < 12) return 'Good morning 🌅'
    if (h < 17) return 'Good afternoon ☀️'
    if (h < 20) return 'Good evening 🌆'
    return 'Good night 🌙'
  }

  return (
    <PageAnimate>
      <main className="page">
        <div className="page-header">
          <h1 className="page-title">{greeting()}</h1>
          <p className="page-sub">
            {format(today, 'EEEE, MMMM d, yyyy')} · Your schedule awaits
          </p>
        </div>

        <ScheduleList
          initialBlocks={JSON.parse(JSON.stringify(blocks))}
          todayString={format(today, 'yyyy-MM-dd')}
          month={today.getMonth()}
          year={today.getFullYear()}
        />
      </main>
    </PageAnimate>
  )
}
