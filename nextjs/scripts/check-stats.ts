import { prisma } from '../lib/prisma';

async function checkStats() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // This month
    const firstDayThisMonth = new Date(currentYear, currentMonth, 1);
    const firstDayLastMonth = new Date(currentYear, currentMonth - 1, 1);
    const firstDayTwoMonthsAgo = new Date(currentYear, currentMonth - 2, 1);

    console.log('Checking data...');
    console.log('Now:', now);
    console.log('This month starts:', firstDayThisMonth);
    console.log('Last month starts:', firstDayLastMonth);

    // Count this month
    const thisMonthCount = await prisma.booking_requests.count({
        where: {
            createdAt: {
                gte: firstDayThisMonth,
                lt: new Date(currentYear, currentMonth + 1, 1),
            },
        },
    });

    // Count last month
    const lastMonthCount = await prisma.booking_requests.count({
        where: {
            createdAt: {
                gte: firstDayLastMonth,
                lt: firstDayThisMonth,
            },
        },
    });

    // Count total
    const totalCount = await prisma.booking_requests.count();

    console.log('\n=== BOOKING COUNTS ===');
    console.log(`Last month (${firstDayLastMonth.toLocaleDateString('id-ID')}): ${lastMonthCount}`);
    console.log(`This month (${firstDayThisMonth.toLocaleDateString('id-ID')}): ${thisMonthCount}`);
    console.log(`Total: ${totalCount}`);

    // Sample data from this month
    const thisMonthData = await prisma.booking_requests.findMany({
        where: {
            createdAt: {
                gte: firstDayThisMonth,
            },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
    });

    console.log('\n=== SAMPLE THIS MONTH DATA ===');
    thisMonthData.forEach((b: any) => {
        console.log(`- ${b.customerName} | ${b.villaName} | ${new Date(b.createdAt).toLocaleDateString('id-ID')}`);
    });

    // Try counting by first customer
    const firstCustomer = thisMonthData[0]?.customerName;
    if (firstCustomer) {
        const customerThisMonth = await prisma.booking_requests.count({
            where: {
                customerName: firstCustomer,
                createdAt: {
                    gte: firstDayThisMonth,
                },
            },
        });

        const customerLastMonth = await prisma.booking_requests.count({
            where: {
                customerName: firstCustomer,
                createdAt: {
                    gte: firstDayLastMonth,
                    lt: firstDayThisMonth,
                },
            },
        });

        console.log(
            `\n=== CUSTOMER "${firstCustomer}" ===`
        );
        console.log(`This month: ${customerThisMonth}`);
        console.log(`Last month: ${customerLastMonth}`);
    }

    // Count villas with multiple bookings
    const villasWithMultiple = await prisma.booking_requests.groupBy({
        by: ['villaName'],
        where: {
            createdAt: {
                gte: firstDayThisMonth,
            },
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
    });

    console.log(`\n=== TOP VILLAS THIS MONTH ===`);
    villasWithMultiple.forEach((v: any) => {
        console.log(`- ${v.villaName}: ${v._count.id}`);
    });

    // Also check if there are any "admin" filters that might result in 84
    const admins = await prisma.booking_requests.groupBy({
        by: ['adminName'],
        where: {
            createdAt: {
                gte: firstDayThisMonth,
            },
            adminName: {
                not: null,
            },
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
    });

    console.log(`\n=== TOP ADMIN THIS MONTH ===`);
    admins.forEach((a: any) => {
        console.log(`- ${a.adminName}: ${a._count.id}`);
    });

    console.log('\nDone!');
    process.exit(0);
}

checkStats().catch((err) => {
    console.error(err);
    process.exit(1);
});
