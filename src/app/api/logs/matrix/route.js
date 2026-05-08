import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { startOfMonth, endOfMonth, eachDayOfInterval, format } from 'date-fns'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const month = parseInt(searchParams.get('month'))
  const year  = parseInt(searchParams.get('year'))

  if (isNaN(month) || isNaN(year)) {
    return NextResponse.json({ error: 'Invalid month/year' }, { status: 400 })
  }

  const start = startOfMonth(new Date(year, month))
  const end   = endOfMonth(start)

  const logs = await prisma.dailyBlockLog.findMany({
    where: { date: { gte: start, lte: end } },
    include: { block: true }
  })

  const mindLogs = await prisma.mindTraining.findMany({
    where: { date: { gte: start, lte: end } }
  })

  // Group by dateString
  const grouped = {}
  logs.forEach(l => {
    const dStr = format(l.date, 'yyyy-MM-dd')
    if (!grouped[dStr]) grouped[dStr] = { blocks: {}, mind: {} }
    grouped[dStr].blocks[l.blockId] = l
  })

  mindLogs.forEach(ml => {
    const dStr = format(ml.date, 'yyyy-MM-dd')
    const tech = ml.technique.toLowerCase().replace(/\s+/g, '_')
    if (!grouped[dStr]) grouped[dStr] = { blocks: {}, mind: {} }
    if (!grouped[dStr].mind) grouped[dStr].mind = {}
    grouped[dStr].mind[tech] = { ...ml, technique: tech }
  })

  // Get all unique techniques ever tracked
  const allUniqueTechs = await prisma.mindTraining.findMany({
    distinct: ['technique'],
    select: { technique: true }
  })
  const DEFAULTS = ['calm_down', 'number_recall', 'quit_smoking', 'quit_addiction']
  const techSet = new Set([
    ...DEFAULTS, 
    ...allUniqueTechs.map(t => t.technique.toLowerCase().replace(/\s+/g, '_'))
  ])
  const techniques = Array.from(techSet)

  return NextResponse.json({ grouped, techniques })
}
