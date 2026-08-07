import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { parseISO, startOfDay, subDays, format } from 'date-fns'

// Helper to calculate habit/discipline completion streak (consecutive days)
const calculateStreak = (logs) => {
  let streak = 0
  const today = startOfDay(new Date())
  
  // Extract completed dates as unique yyyy-MM-dd strings
  const completedDates = new Set(
    logs
      .filter((l) => l.completed)
      .map((l) => format(new Date(l.date), 'yyyy-MM-dd'))
  )
  
  let checkDate = today
  const todayStr = format(today, 'yyyy-MM-dd')
  const yesterdayStr = format(subDays(today, 1), 'yyyy-MM-dd')
  
  // If neither today nor yesterday is completed, the streak is 0
  if (!completedDates.has(todayStr) && !completedDates.has(yesterdayStr)) {
    return 0
  }
  
  // If today isn't completed yet, start counting back from yesterday
  if (!completedDates.has(todayStr)) {
    checkDate = subDays(today, 1)
  }
  
  while (true) {
    const checkStr = format(checkDate, 'yyyy-MM-dd')
    if (completedDates.has(checkStr)) {
      streak++
      checkDate = subDays(checkDate, 1)
    } else {
      break
    }
  }
  
  return streak
}

// GET /api/habits?date=yyyy-MM-dd
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    const dateStr = searchParams.get('date')
    if (!dateStr) return NextResponse.json({ error: 'Date is required' }, { status: 400 })

    const date = startOfDay(parseISO(dateStr))

    // Fetch all habit definitions with logs included for streak calculation
    const habits = await prisma.habit.findMany({
      orderBy: { name: 'asc' },
      include: {
        logs: true
      }
    })

    // Fetch daily logs for the queried date
    const logs = await prisma.dailyHabitLog.findMany({
      where: { date }
    })

    // Map logs to habit definitions
    const logsMap = new Map(logs.map(log => [log.habitId, log.completed]))

    const result = habits.map(habit => {
      const completed = logsMap.get(habit.id) || false
      const streak = calculateStreak(habit.logs)
      return {
        id: habit.id,
        name: habit.name,
        type: habit.type,
        completed,
        streak
      }
    })

    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/habits  body: { name, type }
export async function POST(req) {
  try {
    const { name, type } = await req.json()
    if (!name || !type) {
      return NextResponse.json({ error: 'Name and type are required' }, { status: 400 })
    }

    const normName = name.trim()
    
    // Check if habit already exists
    const existing = await prisma.habit.findUnique({
      where: { name: normName }
    })
    if (existing) {
      return NextResponse.json(existing, { status: 200 })
    }

    const habit = await prisma.habit.create({
      data: {
        name: normName,
        type: type === 'disciplinary' ? 'disciplinary' : 'habit'
      }
    })
    return NextResponse.json(habit, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE /api/habits?id=some-id
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 })

    await prisma.habit.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
