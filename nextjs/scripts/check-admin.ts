import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    // Get Admin 2 specifically
    const admin2Bookings = await prisma.booking_requests.findMany({
        where: {
            adminName: 'Admin 2'
        },
        take: 3,
        select: { id: true, adminName: true, createdAt: true }
    })

    console.log('Admin 2 bookings sample:')
    console.log(JSON.stringify(admin2Bookings, null, 2))

    // Count by exact adminName
    const admins = await prisma.booking_requests.groupBy({
        by: ['adminName'],
        _count: true
    })

    console.log('\nAll admins with total counts:')
    admins.forEach(a => {
        console.log(`  "${a.adminName}": ${a._count}`)
    })

    // Now count Admin 2 by month
    const march = await prisma.booking_requests.count({
        where: {
            adminName: 'Admin 2',
            createdAt: {
                gte: new Date('2026-03-01'),
                lt: new Date('2026-04-01')
            }
        }
    })

    const february = await prisma.booking_requests.count({
        where: {
            adminName: 'Admin 2',
            createdAt: {
                gte: new Date('2026-02-01'),
                lt: new Date('2026-03-01')
            }
        }
    })

    console.log('\nAdmin 2 by month:')
    console.log(`  February: ${february}`)
    console.log(`  March: ${march}`)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
