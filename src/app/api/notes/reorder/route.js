import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// POST /api/notes/reorder  body: { ids: string[] }
export async function POST(req) {
  try {
    const { ids } = await req.json()
    if (!Array.isArray(ids)) {
      return NextResponse.json({ error: 'IDs array required' }, { status: 400 })
    }

    // Perform bulk updates in a transaction
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.quickNote.update({
          where: { id },
          data: { order: index },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
