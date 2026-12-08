import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    // This simulates what the component will do when Admin 2 is selected

    // 1. Get all bookings
    const allBookings = await prisma.booking_requests.findMany({
        take: 10000
    })

    console.log('Total bookings:', allBookings.length)

    // 2. Filter to Admin 2 (exact match like the component now does)
    const admin2Bookings = allBookings.filter(b => b.adminName === 'Admin 2')

    console.log('Admin 2 bookings:', admin2Bookings.length)

    // 3. Calculate stats like calculateStats does
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const thisMonth = admin2Bookings.filter(b => {
        const date = new Date(b.createdAt)
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear
    })

    const lastMonth = admin2Bookings.filter(b => {
        const date = new Date(b.createdAt)
        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        return (
            date.getMonth() === lastMonthDate.getMonth() &&
            date.getFullYear() === lastMonthDate.getFullYear()
        )
    })

    console.log('\nWhen Admin 2 filter is applied:')
    console.log('  This month:', thisMonth.length, '(should be 84)')
    console.log('  Last month:', lastMonth.length, '(should be 24)')
    console.log('  Trend:', thisMonth.length > lastMonth.length ? 'UP' : 'DOWN')
    console.log('  Change %:', Math.round(((thisMonth.length - lastMonth.length) / lastMonth.length) * 100) + '%')
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
