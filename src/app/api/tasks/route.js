import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { startOfDay } from 'date-fns'

// POST /api/tasks  body: { date, taskName, replacedBlockId?, duration? }
export async function POST(req) {
  try {
    const { date: dateStr, taskName, replacedBlockId, duration } = await req.json()
    const date = startOfDay(new Date(dateStr))

    const task = await prisma.suddenTask.create({
      data: { date, taskName, replacedBlockId: replacedBlockId || null, duration: duration || null },
    })

    // Mark the replaced block as displaced in DailyBlockLog
    if (replacedBlockId) {
      await prisma.dailyBlockLog.upsert({
        where: { date_blockId: { date, blockId: replacedBlockId } },
        update: { displaced: true, displacedBy: taskName },
        create: { date, blockId: replacedBlockId, displaced: true, displacedBy: taskName },
      })
    }

    return NextResponse.json(task, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
