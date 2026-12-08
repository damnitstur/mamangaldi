import { CalendarEvent } from "@/api/CalendarApiClient";

function formatIso(year: number, monthZeroIndexed: number, day: number): string {
  const mm = String(monthZeroIndexed + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function buildMonthEvents(year: number, monthZeroIndexed: number): CalendarEvent[] {
  const y = year;
  const m = monthZeroIndexed;
  const mm = String(m + 1).padStart(2, "0");
  const yy = String(y).slice(-2);

  return [
    {
      id: `evt-${y}${mm}-01`,
      booking_code: `BLK-${yy}${mm}-MNT0`,
      title: "Maintenance / Pemeliharaan",
      villa_name: "Mamang Aldi",
      property_id: 1,
      unit_id: 1,
      start: formatIso(y, m, 13),
      end: formatIso(y, m, 16),
      nights: 3,
      is_calendar_block: true,
      status: "maintenance",
      color: { bg: "#fee2e2", border: "#ef4444", text: "#b91c1c" },
    },
    {
      id: `evt-${y}${mm}-02`,
      booking_code: `BK-${yy}${mm}-002`,
      title: "Siti Rahma (Villa Bukit Maleo)",
      villa_name: "Villa Bukit Maleo",
      property_id: 5,
      unit_id: 5,
      start: formatIso(y, m, 8),
      end: formatIso(y, m, 11),
      nights: 3,
      is_calendar_block: false,
      status: "confirmed",
      total_price: 6250000,
      phone: "081234567802",
      color: { bg: "#dcfce7", border: "#22c55e", text: "#15803d" },
    },
    {
      id: `evt-${y}${mm}-03`,
      booking_code: `BLK-${yy}${mm}-MNT1`,
      title: "Maintenance Kolam Renang",
      villa_name: "Mamang Aldi 2",
      property_id: 2,
      unit_id: 2,
      start: formatIso(y, m, 12),
      end: formatIso(y, m, 15),
      nights: 3,
      is_calendar_block: true,
      status: "maintenance",
      color: { bg: "#fee2e2", border: "#ef4444", text: "#b91c1c" },
    },
    {
      id: `evt-${y}${mm}-04`,
      booking_code: `BK-${yy}${mm}-004`,
      title: "Dewi Lestari (Mamang Aldi Hills Safari)",
      villa_name: "Mamang Aldi Hills Safari",
      property_id: 4,
      unit_id: 4,
      start: formatIso(y, m, 15),
      end: formatIso(y, m, 18),
      nights: 3,
      is_calendar_block: false,
      status: "confirmed",
      total_price: 15500000,
      phone: "081234567804",
      color: { bg: "#dcfce7", border: "#22c55e", text: "#15803d" },
    },
    {
      id: `evt-${y}${mm}-05`,
      booking_code: `BK-${yy}${mm}-005`,
      title: "Ahmad Fauzi (Villa Maleo)",
      villa_name: "Villa Maleo",
      property_id: 6,
      unit_id: 6,
      start: formatIso(y, m, 19),
      end: formatIso(y, m, 21),
      nights: 2,
      is_calendar_block: false,
      status: "confirmed",
      total_price: 3500000,
      phone: "081234567805",
      color: { bg: "#dcfce7", border: "#22c55e", text: "#15803d" },
    },
    {
      id: `evt-${y}${mm}-06`,
      booking_code: `BLK-${yy}${mm}-OWN1`,
      title: "Owner Block / Private Event",
      villa_name: "Mamang Aldi 3 Safari",
      property_id: 3,
      unit_id: 3,
      start: formatIso(y, m, 22),
      end: formatIso(y, m, 24),
      nights: 2,
      is_calendar_block: true,
      status: "maintenance",
      color: { bg: "#fef3c7", border: "#f59e0b", text: "#b45309" },
    },
    {
      id: `evt-${y}${mm}-07`,
      booking_code: `BK-${yy}${mm}-007`,
      title: "Hendra Wijaya (Mamang Aldi)",
      villa_name: "Mamang Aldi",
      property_id: 1,
      unit_id: 1,
      start: formatIso(y, m, 25),
      end: formatIso(y, m, 28),
      nights: 3,
      is_calendar_block: false,
      status: "confirmed",
      total_price: 7500000,
      phone: "081234567807",
      color: { bg: "#dcfce7", border: "#22c55e", text: "#15803d" },
    },
  ];
}

function createInitialEvents(): CalendarEvent[] {
  const eventMap = new Map<string, CalendarEvent>();

  // 1. Fixed September & October 2026 events
  buildMonthEvents(2026, 8).forEach((e) => eventMap.set(e.id, e));
  buildMonthEvents(2026, 9).forEach((e) => eventMap.set(e.id, e));

  // 2. Current month and next month relative to runtime date
  const now = new Date();
  const currentY = now.getFullYear();
  const currentM = now.getMonth();
  buildMonthEvents(currentY, currentM).forEach((e) => eventMap.set(e.id, e));

  const nextMonthDate = new Date(currentY, currentM + 1, 1);
  buildMonthEvents(nextMonthDate.getFullYear(), nextMonthDate.getMonth()).forEach((e) =>
    eventMap.set(e.id, e)
  );

  return Array.from(eventMap.values());
}

export const initialMockCalendarEvents: CalendarEvent[] = createInitialEvents();
