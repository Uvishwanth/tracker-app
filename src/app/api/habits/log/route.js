import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { parseISO, startOfDay } from 'date-fns'

// POST /api/habits/log  body: { date, habitId, completed }
export async function POST(req) {
  try {
    const { date: dateStr, habitId, completed } = await req.json()
    if (!dateStr || !habitId) {
      return NextResponse.json({ error: 'Date and habitId are required' }, { status: 400 })
    }

    const date = startOfDay(parseISO(dateStr))

    const log = await prisma.dailyHabitLog.upsert({
      where: {
        date_habitId: {
          date,
          habitId
        }
      },
      update: {
        completed: !!completed
      },
      create: {
        date,
        habitId,
        completed: !!completed
      }
    })

    return NextResponse.json(log)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
