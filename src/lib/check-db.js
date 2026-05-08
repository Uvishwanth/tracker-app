import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
})
const prisma = new PrismaClient({ adapter })

async function main() {
  const blocks = await prisma.scheduleBlock.findMany({ orderBy: { order: 'asc' } })
  console.log('--- DB BLOCKS ---')
  blocks.forEach(b => {
    console.log(`Order ${b.order}: ${b.label} [${b.startTime}-${b.endTime}] - flexOptions: ${b.flexOptions}`)
  })
}

main()
  .finally(() => prisma.$disconnect())
