import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/notes  — pinned first, then by updatedAt desc
export async function GET() {
  try {
    const notes = await prisma.quickNote.findMany({
      orderBy: [{ pinned: 'desc' }, { order: 'asc' }, { updatedAt: 'desc' }],
    })
    return NextResponse.json(notes)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/notes  body: { title?, body, color? }
export async function POST(req) {
  try {
    const data = await req.json()
    const note = await prisma.quickNote.create({ data })
    return NextResponse.json(note, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
