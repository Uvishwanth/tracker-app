const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const all = await prisma.mindTraining.findMany({
    orderBy: { date: 'desc' },
    take: 20
  });
  console.log('--- Mind Training Records ---');
  all.forEach(r => {
    console.log(`[${r.date.toISOString().split('T')[0]}] ${r.technique}: ${r.done ? 'DONE' : 'FAILED'} | Score: ${r.score || 'N/A'}`);
  });
  await prisma.$disconnect();
}

check();
