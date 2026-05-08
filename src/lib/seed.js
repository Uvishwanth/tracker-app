import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
})
const prisma = new PrismaClient({ adapter })

const blocks = [
  { order: 1,  startTime: '06:00', endTime: '06:15', label: 'Wake Up & Prep',              category: 'morning',  isFlexible: false, isAssignable: false },
  { order: 2,  startTime: '06:15', endTime: '08:30', label: 'Morning Jog',                  category: 'morning',  isFlexible: false, isAssignable: false },
  { order: 3,  startTime: '08:30', endTime: '09:00', label: 'Return to PG',                 category: 'morning',  isFlexible: false, isAssignable: false },
  { order: 4,  startTime: '09:00', endTime: '10:00', label: 'Freshen Up + Tiffin',          category: 'morning',  isFlexible: false, isAssignable: false },
  { order: 5,  startTime: '10:00', endTime: '13:00', label: 'Deep Work — Block 1',          category: 'work',     isFlexible: false, isAssignable: true  },
  { order: 6,  startTime: '13:00', endTime: '14:00', label: 'Lunch Break',                  category: 'break',    isFlexible: false, isAssignable: false },
  { order: 7,  startTime: '14:00', endTime: '17:30', label: 'Deep Work — Block 2',          category: 'work',     isFlexible: false, isAssignable: true  },
  { order: 8,  startTime: '17:30', endTime: '19:30', label: 'Evening Flex / Workout',          category: 'flex',     isFlexible: true,  isAssignable: false, flexOptions: 'Park Walk,Client Call' },
  { order: 9,  startTime: '19:30', endTime: '20:00', label: 'Brain Training',               category: 'mind',     isFlexible: false, isAssignable: false },
  { order: 10, startTime: '20:00', endTime: '21:00', label: 'Dinner + Walk',                category: 'evening',  isFlexible: false, isAssignable: false },
  { order: 11, startTime: '21:10', endTime: '22:15', label: 'Evening Focus',                category: 'evening',  isFlexible: true,  isAssignable: false, flexOptions: 'Marketing & Sales Learning,Business Breakdown,Self-Improvement Research' },
  { order: 12, startTime: '22:15', endTime: '23:00', label: 'Book Reading',                  category: 'evening',  isFlexible: false, isAssignable: false, hasTimer: true },
  { order: 13, startTime: '23:05', endTime: '23:30', label: 'Sleep Prep',                   category: 'evening',  isFlexible: false, isAssignable: false },
]

async function main() {
  console.log('🧹 Cleaning up existing logs and blocks...')
  await prisma.dailyBlockLog.deleteMany()
  await prisma.scheduleBlock.deleteMany()
  
  await prisma.scheduleBlock.createMany({ data: blocks })
  console.log(`✅ Seeded ${blocks.length} schedule blocks with updated evening routine.`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
