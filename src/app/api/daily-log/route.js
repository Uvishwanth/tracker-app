import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { startOfDay } from 'date-fns'

// GET /api/daily-log?date=YYYY-MM-DD
export async function GET(req) {
  const { searchParams } = new URL(req.url)
  const dateStr = searchParams.get('date')
  if (!dateStr) return NextResponse.json({ error: 'date required' }, { status: 400 })

  try {
    const date = startOfDay(new Date(dateStr))
    const logs = await prisma.dailyBlockLog.findMany({
      where: { date },
      include: { block: true },
    })
    return NextResponse.json(logs)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/daily-log  body: { date, blockId, completed?, taskNote?, displaced?, displacedBy?, flexChoice? }
export async function POST(req) {
  try {
    const { date: dateStr, blockId, ...data } = await req.json()
    const date = startOfDay(new Date(dateStr))

    const log = await prisma.dailyBlockLog.upsert({
      where: { date_blockId: { date, blockId } },
      update: data,
      create: { date, blockId, ...data },
    })
    return NextResponse.json(log)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
