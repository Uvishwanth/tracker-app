import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const blocks = await prisma.scheduleBlock.findMany({
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(blocks)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
