export interface MockDashboardData {
  invoice_stats: {
    total_revenue: number;
  };
  booking_stats: {
    revenue: {
      bookings: number;
      total: number;
    };
    status_distribution: Record<string, number>;
  };
  villa_stats: {
    total: number;
    published: number;
    draft: number;
    average_rating: number;
  };
  user_stats: {
    total_users: number;
  };
  recent_bookings: Array<{
    id: number;
    guest_name: string;
    checkin_date: string;
    villa_name: string;
    status: string;
    amount: number;
  }>;
}

export const initialMockDashboardData: MockDashboardData = {
  invoice_stats: {
    total_revenue: 142500000,
  },
  booking_stats: {
    revenue: {
      bookings: 28,
      total: 142500000,
    },
    status_distribution: {
      approved: 18,
      pending: 6,
      cancel: 4,
    },
  },
  villa_stats: {
    total: 6,
    published: 6,
    draft: 0,
    average_rating: 4.95,
  },
  user_stats: {
    total_users: 8,
  },
  recent_bookings: [
    {
      id: 101,
      guest_name: "Budi Santoso",
      checkin_date: "2026-09-15",
      villa_name: "Mamang Aldi 1",
      status: "approved",
      amount: 4500000,
    },
    {
      id: 102,
      guest_name: "Siti Rahma",
      checkin_date: "2026-09-18",
      villa_name: "Villa Bukit Maleo",
      status: "approved",
      amount: 3750000,
    },
    {
      id: 103,
      guest_name: "Hendra Gunawan",
      checkin_date: "2026-09-20",
      villa_name: "Mamang Aldi 2",
      status: "pending",
      amount: 2750000,
    },
    {
      id: 104,
      guest_name: "Dewi Lestari",
      checkin_date: "2026-09-22",
      villa_name: "Mamang Aldi Hills Safari",
      status: "approved",
      amount: 8500000,
    },
    {
      id: 105,
      guest_name: "Ahmad Fauzi",
      checkin_date: "2026-09-25",
      villa_name: "Villa Maleo",
      status: "approved",
      amount: 3500000,
    },
    {
      id: 106,
      guest_name: "Rina Wijaya",
      checkin_date: "2026-09-27",
      villa_name: "Mamang Aldi 3 Safari",
      status: "pending",
      amount: 2500000,
    },
    {
      id: 107,
      guest_name: "Arif Kurniawan",
      checkin_date: "2026-10-02",
      villa_name: "Mamang Aldi 1",
      status: "approved",
      amount: 7500000,
    },
    {
      id: 108,
      guest_name: "Maya Indah",
      checkin_date: "2026-10-05",
      villa_name: "Villa Bukit Maleo",
      status: "cancel",
      amount: 3750000,
    },
    {
      id: 109,
      guest_name: "Rizky Pratama",
      checkin_date: "2026-10-10",
      villa_name: "Mamang Aldi 2",
      status: "approved",
      amount: 5500000,
    },
    {
      id: 110,
      guest_name: "Putri Anggraini",
      checkin_date: "2026-10-14",
      villa_name: "Mamang Aldi Hills Safari",
      status: "pending",
      amount: 15500000,
    },
  ],
};
