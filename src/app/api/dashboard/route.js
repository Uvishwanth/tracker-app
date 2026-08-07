import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { startOfDay, subDays, format } from 'date-fns'

// Helper to calculate productive hours (excludes "break" slots)
const getProductiveHoursStats = (slots) => {
  let scheduledMin = 0
  let completedMin = 0

  slots.forEach((s) => {
    const category = (s.category || '').trim().toLowerCase()
    if (category !== 'break') {
      const [sH, sM] = s.startTime.split(':').map(Number)
      const [eH, eM] = s.endTime.split(':').map(Number)
      const startMin = sH * 60 + sM
      const endMin = eH * 60 + eM
      if (endMin > startMin) {
        const duration = endMin - startMin
        scheduledMin += duration
        if (s.completed) {
          completedMin += duration
        }
      }
    }
  })

  return {
    scheduledHrs: Math.round((scheduledMin / 60) * 10) / 10,
    completedHrs: Math.round((completedMin / 60) * 10) / 10,
  }
}

export async function GET() {
  try {
    const today = startOfDay(new Date())

    // Helper to calculate completion stats for a given day
    const getDailyProgress = async (day) => {
      const dayStart = startOfDay(day)
      const slots = await prisma.dynamicSlot.findMany({
        where: { date: dayStart }
      })

      const total = slots.length
      const done = slots.filter(s => s.completed).length
      const prod = getProductiveHoursStats(slots)

      return {
        percent: total > 0 ? Math.round((done / total) * 100) : 0,
        done,
        total,
        completedProdHrs: prod.completedHrs,
        scheduledProdHrs: prod.scheduledHrs
      }
    }

    // ── Weekly Completion (Last 7 Days) ───────────────────
    const last7 = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i))
    const weeklyCompletion = await Promise.all(
      last7.map(async (day) => {
        const prog = await getDailyProgress(day)
        return {
          day: format(day, 'EEE'),
          date: format(day, 'yyyy-MM-dd'),
          ...prog
        }
      })
    )

    // ── Category Distribution (Last 7 Days) ───────────────
    const weekStart = last7[0]
    const completedSlotsWeek = await prisma.dynamicSlot.findMany({
      where: {
        date: { gte: weekStart, lte: today },
        completed: true
      }
    })

    const catCount = {}
    completedSlotsWeek.forEach((slot) => {
      const cat = slot.category || 'work'
      catCount[cat] = (catCount[cat] || 0) + 1
    })
    const categoryDistribution = Object.entries(catCount).map(([category, count]) => ({
      category,
      count
    }))

    // ── 30-day Trend ─────────────────────────────────────
    const last30 = Array.from({ length: 30 }, (_, i) => subDays(today, 29 - i))
    const monthlyTrend = await Promise.all(
      last30.map(async (day) => {
        const prog = await getDailyProgress(day)
        return {
          day: format(day, 'dd'),
          date: format(day, 'MM/dd'),
          percent: prog.percent
        }
      })
    )

    // ── Today Stats ───────────────────────────────────────
    const todaySlots = await prisma.dynamicSlot.findMany({
      where: { date: today }
    })
    const todayProg = await getDailyProgress(today)
    const todayPercent = todayProg.percent
    const todayProd = getProductiveHoursStats(todaySlots)

    const weekAvg = weeklyCompletion.length > 0 
      ? Math.round(weeklyCompletion.reduce((sum, d) => sum + d.percent, 0) / weeklyCompletion.length)
      : 0

    // Current Streak: consecutive days (going backwards) with >=50% completion
    let currentStreak = 0
    for (const d of [...last30].reverse()) {
      const prog = await getDailyProgress(d)
      if (prog.total > 0 && prog.percent >= 50) {
        currentStreak++
      } else if (prog.total > 0) {
        break // Broke the streak on a scheduled day
      }
    }

    const totalDone = await prisma.dynamicSlot.count({
      where: { completed: true }
    })

    // ── Pending Tasks from previous days ───────────────────
    const pendingSlots = await prisma.dynamicSlot.findMany({
      where: {
        date: { lt: today },
        completed: false
      },
      orderBy: { date: 'asc' }
    })

    const pendingTasks = pendingSlots.map(s => ({
      id: s.id,
      taskName: s.taskName,
      dateString: format(s.date, 'yyyy-MM-dd'),
      timeString: `${s.startTime} - ${s.endTime}`,
      category: s.category
    }))

    return NextResponse.json({
      weeklyCompletion,
      categoryDistribution,
      monthlyTrend,
      mindScores: [],
      stats: { todayPercent, weekAvg, currentStreak, totalDone, todayProd },
      pendingTasks
    })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
