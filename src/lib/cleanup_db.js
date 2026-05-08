const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clean() {
  const all = await prisma.mindTraining.findMany();
  console.log(`Cleaning ${all.length} records...`);
  
  for (const r of all) {
    const normalized = r.technique.toLowerCase().replace(/\s+/g, '_');
    if (normalized !== r.technique) {
      console.log(`Normalizing: "${r.technique}" -> "${normalized}"`);
      try {
        await prisma.mindTraining.update({
          where: { id: r.id },
          data: { technique: normalized }
        });
      } catch (e) {
        console.log(`Conflict for ${normalized} on ${r.date}, merging...`);
        // If conflict, delete this one (the capitalized one)
        await prisma.mindTraining.delete({ where: { id: r.id } });
      }
    }
  }
  console.log('Cleanup complete.');
  await prisma.$disconnect();
}

clean();
