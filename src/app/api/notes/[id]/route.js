import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// PATCH /api/notes/[id]  body: partial note fields
export async function PATCH(req, { params }) {
  try {
    const { id } = await params
    const data = await req.json()
    const note = await prisma.quickNote.update({ where: { id }, data })
    return NextResponse.json(note)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE /api/notes/[id]
export async function DELETE(req, { params }) {
  try {
    const { id } = await params
    await prisma.quickNote.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
