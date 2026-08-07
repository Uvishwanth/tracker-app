import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/tracker/categories
export async function GET(req) {
  try {
    const categories = await prisma.customCategory.findMany({
      orderBy: { name: 'asc' }
    })
    
    if (categories.length === 0) {
      // Return default seed categories
      const defaults = [
        { id: 'work', name: 'work', color: '#6366f1' },
        { id: 'morning', name: 'morning', color: '#f59e0b' },
        { id: 'break', name: 'break', color: '#10b981' },
        { id: 'flex', name: 'flex', color: '#8b5cf6' },
        { id: 'mind', name: 'mind', color: '#06b6d4' },
        { id: 'evening', name: 'evening', color: '#64748b' }
      ]
      return NextResponse.json(defaults)
    }
    return NextResponse.json(categories)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/tracker/categories
export async function POST(req) {
  try {
    const { name, color } = await req.json()
    if (!name || !color) {
      return NextResponse.json({ error: 'Name and color are required' }, { status: 400 })
    }

    const normName = name.trim().toLowerCase()
    
    // Check if category already exists (to prevent unique constraint error)
    const existing = await prisma.customCategory.findUnique({
      where: { name: normName }
    })
    if (existing) {
      return NextResponse.json(existing, { status: 200 })
    }

    const category = await prisma.customCategory.create({
      data: {
        name: normName,
        color: color.trim()
      }
    })
    return NextResponse.json(category, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
