'use server'

import prisma from '@/lib/prisma'
import { startOfMonth, endOfMonth, eachDayOfInterval, format, startOfDay } from 'date-fns'

export async function getMonthlyProgress(year, month) {
  const startDate = startOfMonth(new Date(year, month))
  const endDate = endOfMonth(new Date(year, month))

  const entries = await prisma.dailyProgress.findMany({
    where: {
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
  })

  // Create a map for quick lookup
  const entryMap = {}
  entries.forEach((entry) => {
    entryMap[format(entry.date, 'yyyy-MM-dd')] = entry
  })

  // Generate all days in the month
  const allDays = eachDayOfInterval({ start: startDate, end: endDate })

  return allDays.map((day) => {
    const dateStr = format(day, 'yyyy-MM-dd')
    return {
      date: day,
      dateString: dateStr,
      ...(entryMap[dateStr] || { completed: false, notes: '' }),
    }
  })
}

export async function toggleProgress(dateString, completed) {
  const date = startOfDay(new Date(dateString))
  
  return await prisma.dailyProgress.upsert({
    where: { date },
    update: { completed },
    create: {
      date,
      completed,
    },
  })
}

export async function updateNotes(dateString, notes) {
  const date = startOfDay(new Date(dateString))

  return await prisma.dailyProgress.upsert({
    where: { date },
    update: { notes },
    create: {
      date,
      notes,
    },
  })
}
