import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { startOfDay, subDays, isSameDay } from 'date-fns'
import { getRandomPunishment } from '@/lib/punishments'

const HABITS = ['quit_smoking', 'quit_addiction']
const TECHNIQUES = ['calm_down', 'number_recall', ...HABITS]

// Compute consecutive-day streak for a technique (from today backwards)
async function computeStreak(technique) {
  const records = await prisma.mindTraining.findMany({
    where: { technique, done: true },
    orderBy: { date: 'desc' },
    take: 90,
  })

  let streak = 0
  let check = startOfDay(new Date())

  for (const r of records) {
    const rDay = startOfDay(new Date(r.date))
    if (isSameDay(rDay, check)) {
      streak++
      check = subDays(check, 1)
    } else if (rDay < check) {
      break
    }
  }
  return streak
}

// GET /api/mind?date=YYYY-MM-DD
export async function GET(req) {
  const { searchParams } = new URL(req.url)
  const dateStr = searchParams.get('date')
  if (!dateStr) return NextResponse.json({ error: 'date required' }, { status: 400 })

  try {
    const date = startOfDay(new Date(dateStr))
    
    // Fetch all records for today
    const dayEntries = await prisma.mindTraining.findMany({ where: { date } })
    const entryMap = Object.fromEntries(dayEntries.map((e) => [e.technique.toLowerCase().replace(/\s+/g, '_'), e]))

    // Get all unique techniques ever tracked and normalize them
    const allUniqueTechs = await prisma.mindTraining.findMany({
      distinct: ['technique'],
      select: { technique: true }
    })
    
    // Combine hardcoded defaults with unique ones from DB (all lowercase)
    const techSet = new Set([
      ...TECHNIQUES, 
      ...allUniqueTechs.map(t => t.technique.toLowerCase().replace(/\s+/g, '_'))
    ])
    const finalTechList = Array.from(techSet)

    const result = await Promise.all(
      finalTechList.map(async (t) => {
        const streak = await computeStreak(t)
        const score = Math.min(streak * 15, 100)
        return {
          technique: t,
          streak,
          score,
          isHabit: HABITS.includes(t) || !TECHNIQUES.includes(t), // Custom ones are treated as habits
          ...(entryMap[t] || { done: false, note: null, duration: null, punishment: null }),
        }
      })
    )
    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/mind  body: { date, technique, done, note?, duration? }
export async function POST(req) {
  try {
    let { date: dateStr, technique, ...data } = await req.json()
    // Normalize technique key for consistency
    technique = technique.toLowerCase().replace(/\s+/g, '_')
    const date = startOfDay(new Date(dateStr))

    // Handle punishment for habits
    let finalData = { ...data }
    if (HABITS.includes(technique)) {
      if (data.done === false) {
        // If they failed, assign a random punishment if one doesn't exist yet for today
        const existing = await prisma.mindTraining.findUnique({
          where: { date_technique: { date, technique } }
        })
        if (!existing?.punishment) {
          finalData.punishment = getRandomPunishment()
        }
      } else {
        // If they succeeded, clear the punishment
        finalData.punishment = null
      }
    }

    const entry = await prisma.mindTraining.upsert({
      where: { date_technique: { date, technique } },
      update: { ...finalData, technique }, // Force technique to normalized value
      create: { date, technique, ...finalData },
    })
    
    // Return updated streak + score too
    const streak = await computeStreak(technique)
    return NextResponse.json({ 
      ...entry, 
      streak, 
      score: Math.min(streak * 15, 100),
      isHabit: HABITS.includes(technique)
    })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
export async function DELETE(req) {
  try {
    let { technique } = await req.json()
    technique = technique.toLowerCase().replace(/\s+/g, '_')

    await prisma.mindTraining.deleteMany({
      where: {
        OR: [
          { technique },
          { technique: technique.replace(/_/g, ' ') }
        ]
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Mind DELETE Error:', error)
    return NextResponse.json({ error: 'Failed to delete technique' }, { status: 500 })
  }
}
