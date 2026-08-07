import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// PATCH /api/tracker/slots/[id]  body: partial dynamic slot fields
export async function PATCH(req, { params }) {
  try {
    const { id } = await params
    const data = await req.json()
    const slot = await prisma.dynamicSlot.update({
      where: { id },
      data,
    })
    return NextResponse.json(slot)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE /api/tracker/slots/[id]
export async function DELETE(req, { params }) {
  try {
    const { id } = await params
    await prisma.dynamicSlot.delete({
      where: { id },
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
