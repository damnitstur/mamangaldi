import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10)
  
  const admin = await prisma.users.upsert({
    where: { email: 'admin@elhafz.com' },
    update: {},
    create: {
      email: 'admin@elhafz.com',
      name: 'Admin Elhafz',
      password: hashedPassword,
      role: 'admin',
    },
  })

  console.log('Admin user created:', admin)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })