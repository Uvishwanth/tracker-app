import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { parseISO, startOfDay } from 'date-fns'

// GET /api/tracker/slots?date=yyyy-MM-dd or ?month=yyyy-MM
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    const dateStr = searchParams.get('date')
    const monthStr = searchParams.get('month')

    if (monthStr) {
      const [year, month] = monthStr.split('-').map(Number)
      const startDate = new Date(year, month - 1, 1)
      const endDate = new Date(year, month, 0, 23, 59, 59, 999)
      const slots = await prisma.dynamicSlot.findMany({
        where: {
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      })
      return NextResponse.json(slots)
    }

    if (!dateStr) return NextResponse.json({ error: 'Date or month is required' }, { status: 400 })

    const date = startOfDay(parseISO(dateStr))
    const slots = await prisma.dynamicSlot.findMany({
      where: { date },
      orderBy: { startTime: 'asc' },
    })
    return NextResponse.json(slots)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/tracker/slots  body: { date, startTime, endTime, taskName, category?, description?, priority?, progress?, subtasks? }
export async function POST(req) {
  try {
    const { date: dateStr, startTime, endTime, taskName, category, description, priority, progress, subtasks } = await req.json()
    if (!dateStr || !startTime || !endTime || !taskName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const date = startOfDay(parseISO(dateStr))
    const slot = await prisma.dynamicSlot.create({
      data: {
        date,
        startTime,
        endTime,
        taskName,
        category: category || 'work',
        description: description || null,
        priority: priority || 'medium',
        progress: typeof progress === 'number' ? progress : 0,
        subtasks: subtasks || null,
        completed: false,
      },
    })
    return NextResponse.json(slot, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
