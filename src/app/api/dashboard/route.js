import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { startOfDay, subDays, format, isSameDay } from 'date-fns'

export async function GET() {
  try {
    const today = startOfDay(new Date())

    const last7 = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i))

    // ── Completion Calculation Helper ───────────────────
    const getDailyProgress = async (day) => {
      const scheduleDone = await prisma.dailyBlockLog.count({
        where: { date: day, completed: true, block: { category: { not: 'mind' } } }
      })
      const mindDone = await prisma.mindTraining.count({
        where: { date: day, done: true }
      })
      
      // We need a consistent denominator
      const scheduleTotal = await prisma.scheduleBlock.count({
        where: { category: { not: 'mind' } }
      })
      // For mind total, we use all unique techniques found in DB + defaults
      const mindTechs = await prisma.mindTraining.findMany({ distinct: ['technique'], select: { technique: true } })
      const mindTotal = Math.max(4, mindTechs.length) // At least the 4 defaults

      const total = scheduleTotal + mindTotal
      const done = scheduleDone + mindDone
      return {
        percent: total > 0 ? Math.round((done / total) * 100) : 0,
        done,
        total
      }
    }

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

    // ── Category distribution (last 7 days) ───────────────
    const blocks = await prisma.scheduleBlock.findMany()
    const blockMap = Object.fromEntries(blocks.map((b) => [b.id, b]))

    const weekStart = last7[0]
    const allLogs = await prisma.dailyBlockLog.findMany({
      where: { 
        date: { gte: weekStart, lte: today }, 
        completed: true,
        block: { category: { not: 'mind' } }
      },
    })

    const catCount = {}
    allLogs.forEach((log) => {
      const cat = blockMap[log.blockId]?.category || 'other'
      catCount[cat] = (catCount[cat] || 0) + 1
    })
    const categoryDistribution = Object.entries(catCount).map(([category, count]) => ({
      category,
      count,
    }))

    // ── 30-day trend ─────────────────────────────────────
    const last30 = Array.from({ length: 30 }, (_, i) => subDays(today, 29 - i))
    const monthlyTrend = await Promise.all(
      last30.map(async (day) => {
        const prog = await getDailyProgress(day)
        return {
          day: format(day, 'dd'),
          date: format(day, 'MM/dd'),
          percent: prog.percent,
        }
      })
    )

    // ── Mind training streaks (Dynamic) ───────────────────
    const uniqueTechRecords = await prisma.mindTraining.findMany({
      distinct: ['technique'],
      select: { technique: true }
    })
    const techSet = new Set([
      'calm_down', 'number_recall', 'quit_smoking', 'quit_addiction',
      ...uniqueTechRecords.map(t => t.technique.toLowerCase().replace(/\s+/g, '_'))
    ])
    const techniques = Array.from(techSet)
    const NAME_MAP = {
      calm_down: 'Calm Down',
      number_recall: 'Number Recall',
      quit_smoking: 'Quit Smoking',
      quit_addiction: 'Quit Addiction'
    }

    const mindScores = await Promise.all(
      techniques.map(async (technique) => {
        // Query both normalized and original names to be safe
        const records = await prisma.mindTraining.findMany({
          where: { 
            OR: [
              { technique },
              { technique: technique.replace(/_/g, ' ') }
            ],
            done: true 
          },
          orderBy: { date: 'desc' },
          take: 90,
        })
        let streak = 0
        let check = startOfDay(new Date())
        for (const r of records) {
          const rDay = startOfDay(new Date(r.date))
          if (isSameDay(rDay, check)) { streak++; check = subDays(check, 1) }
          else if (rDay < check) break
        }
        return {
          technique: NAME_MAP[technique] || technique.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
          streak,
          score: Math.min(streak * 15, 100),
        }
      })
    )

    // ── Today stats ───────────────────────────────────────
    const todayProg = await getDailyProgress(today)
    const todayPercent = todayProg.percent

    const weekAvg = Math.round(weeklyCompletion.reduce((s, d) => s + d.percent, 0) / 7)

    // current streak (consecutive days with >50% done)
    let currentStreak = 0
    for (const d of [...last30].reverse()) {
      const prog = await getDailyProgress(d)
      if (prog.percent >= 50) currentStreak++
      else break
    }

    const totalDone = await prisma.dailyBlockLog.count({ 
      where: { 
        completed: true,
        block: { category: { not: 'mind' } }
      } 
    }) + await prisma.mindTraining.count({ where: { done: true } })

    return NextResponse.json({
      weeklyCompletion,
      categoryDistribution,
      monthlyTrend,
      mindScores,
      stats: { todayPercent, weekAvg, currentStreak, totalDone },
    })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
