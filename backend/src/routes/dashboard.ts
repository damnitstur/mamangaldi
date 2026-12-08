import { Hono } from 'hono';
import { db } from '../db';
import { properties, bookings, users } from '../db/schema';
import { eq, desc } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';

const dashboardApp = new Hono();

dashboardApp.get('/', authMiddleware, async (c) => {
  try {
    const allProps = await db.select().from(properties);
    const totalVillas = allProps.length;
    const publishedVillas = allProps.filter((p) => p.status === 'published').length;

    const allBookings = await db
      .select({
        id: bookings.id,
        bookingCode: bookings.bookingCode,
        propertyName: properties.name,
        customerName: bookings.customerName,
        checkIn: bookings.checkIn,
        totalPrice: bookings.totalPrice,
        status: bookings.status,
      })
      .from(bookings)
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .orderBy(desc(bookings.createdAt))
      .limit(10);

    const allUsers = await db.select({ id: users.id }).from(users);

    const statusDistribution: Record<string, number> = {
      approved: 0,
      pending: 0,
      cancel: 0,
    };
    let totalRevenue = 0;

    allBookings.forEach((b) => {
      const st = b.status || 'pending';
      statusDistribution[st] = (statusDistribution[st] || 0) + 1;
      if (['approved', 'confirmed', 'completed', 'checked_in', 'checked_out'].includes(st)) {
        totalRevenue += Number(b.totalPrice || 0);
      }
    });

    const recent_bookings = allBookings.map((b) => ({
      id: b.id,
      guest_name: b.customerName || 'Tamu',
      checkin_date: b.checkIn || new Date().toISOString().split('T')[0],
      villa_name: b.propertyName || 'Mamang Aldi',
      status: b.status || 'pending',
      amount: Number(b.totalPrice || 0),
    }));

    const data = {
      invoice_stats: {
        total_revenue: totalRevenue,
      },
      booking_stats: {
        revenue: {
          bookings: allBookings.length,
          total: totalRevenue,
        },
        status_distribution: statusDistribution,
      },
      villa_stats: {
        total: totalVillas,
        published: publishedVillas,
        draft: totalVillas - publishedVillas,
        average_rating: 4.9,
      },
      user_stats: {
        total_users: allUsers.length,
      },
      recent_bookings,
    };

    return c.json({
      success: true,
      data,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default dashboardApp;
