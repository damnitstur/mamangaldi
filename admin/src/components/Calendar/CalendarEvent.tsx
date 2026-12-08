import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CalendarPlus, Wallet, Users, Trash2, Loader2 } from 'lucide-react'
import { calendarApiClient } from '@/api/CalendarApiClient'
import { toast } from 'sonner'

const DAYS_OF_WEEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

interface VillaColor {
  bg: string
  border: string
  text: string
}

const VILLA_COLORS: VillaColor[] = [
  { bg: 'hsl(217.2 91.2% 59.8% / 0.15)', border: 'hsl(217.2 91.2% 59.8%)', text: 'hsl(217.2 91.2% 59.8%)' },
  { bg: 'hsl(262.1 83.3% 57.8% / 0.15)', border: 'hsl(262.1 83.3% 57.8%)', text: 'hsl(262.1 83.3% 57.8%)' },
  { bg: 'hsl(316.6 74.5% 50.4% / 0.15)', border: 'hsl(316.6 74.5% 50.4%)', text: 'hsl(316.6 74.5% 50.4%)' },
  { bg: 'hsl(142.1 76.2% 36.3% / 0.15)', border: 'hsl(142.1 76.2% 36.3%)', text: 'hsl(142.1 76.2% 36.3%)' },
  { bg: 'hsl(35.5 91.7% 32.9% / 0.15)', border: 'hsl(35.5 91.7% 32.9%)', text: 'hsl(35.5 91.7% 32.9%)' },
  { bg: 'hsl(346.8 77.2% 49.8% / 0.15)', border: 'hsl(346.8 77.2% 49.8%)', text: 'hsl(346.8 77.2% 49.8%)' },
]

interface CalendarEvent {
  id: string
  booking_code: string
  title: string
  villa_name: string
  property_id: number
  unit_id: number
  start: string
  end: string
  nights: number
  is_calendar_block: boolean
  status: string
  total_price?: number
  phone?: string
  color?: VillaColor
  isStart?: boolean
  isEnd?: boolean
}

interface CalendarEventProps {
  events?: CalendarEvent[]
  year?: number
  month?: number
  villas?: any[]
  onRefresh?: () => void
  selectedVillas?: string[]
}

const CELL_WIDTH = 56; // Lebar fixed kolom tanggal dalam piksel

const CalendarEventComponent: React.FC<CalendarEventProps> = ({
  events = [],
  year,
  month,
  villas = [],
  selectedVillas = [],
  onRefresh,
}) => {
  const navigate = useNavigate()
  const today = new Date()
  const targetYear = year ?? today.getFullYear()
  const targetMonth = month ?? today.getMonth()

  // Modal states (Only Event Detail is kept inline)
  const [eventDetailOpen, setEventDetailOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [deletingBlock, setDeletingBlock] = useState(false)

  const handleUnblock = async () => {
    if (!selectedEvent) return
    if (!window.confirm(`Apakah Anda yakin ingin menghapus block kalender ini (${selectedEvent.title}) dan membuka kembali tanggalnya?`)) {
      return
    }

    setDeletingBlock(true)
    try {
      await calendarApiClient.unblock(selectedEvent.property_id, {
        start_date: selectedEvent.start,
        end_date: selectedEvent.end,
      })
      toast.success('Block kalender berhasil dihapus dan tanggal dibuka kembali')
      setEventDetailOpen(false)
      if (onRefresh) onRefresh()
    } catch (err: any) {
      console.error('Error deleting block:', err)
      toast.error(err.response?.data?.message || err.message || 'Gagal menghapus block')
    } finally {
      setDeletingBlock(false)
    }
  }

  // ─── Filter & Process Properties ──────────────────────────
  const filteredProperties = useMemo(() => {
    return villas.filter((v) => selectedVillas.includes(String(v.id)))
  }, [villas, selectedVillas])

  // Group events by unit_id
  const eventsByUnit = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>()
    events.forEach((event) => {
      const uId = Number(event.unit_id)
      if (!uId) return
      if (!map.has(uId)) {
        map.set(uId, [])
      }
      map.get(uId)!.push(event)
    })
    return map
  }, [events])

  const firstDayOfMonth = new Date(targetYear, targetMonth, 1)
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0)
  const daysInMonth = lastDayOfMonth.getDate()

  // Generate days array for Sum-X (columns)
  const daysOfMonth = useMemo(() => {
    const list = []
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(targetYear, targetMonth, day)
      list.push({
        day,
        date,
        isToday: date.toDateString() === today.toDateString(),
        dayOfWeek: DAYS_OF_WEEK[date.getDay()],
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
      })
    }
    return list
  }, [targetYear, targetMonth, daysInMonth])

  // Color Mapping
  const villaColorMap = useMemo(() => {
    const map = new Map<string, VillaColor>()
    villas.forEach((v, idx) => {
      map.set(String(v.id), VILLA_COLORS[idx % VILLA_COLORS.length])
    })
    return map
  }, [villas])

  const handleEventClick = (event: CalendarEvent, e: React.MouseEvent): void => {
    e.stopPropagation()
    setSelectedEvent(event)
    setEventDetailOpen(true)
  }

  const formatDateDisplay = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  // ─── Timeline Bar Render Helper ──────────────────────────
  const renderTimelineBars = (unitId: number, color: VillaColor | undefined, villaId?: number) => {
    const unitEvents = events.filter((e) => {
      if (villaId && Number(e.property_id) === Number(villaId)) return true
      if (Number(e.unit_id) === Number(unitId)) return true
      return false
    })

    return unitEvents.map((event) => {
      const checkinDate = new Date(event.start)
      const checkoutDate = new Date(event.end)

      // Hitung overlap di dalam bulan aktif
      const activeStart = new Date(targetYear, targetMonth, 1)
      const activeEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59)

      // Skip if event ends before active month or starts after active month
      if (checkoutDate < activeStart || checkinDate > activeEnd) return null

      // Hitung index start dan checkout limit di bulan ini
      const displayStart = checkinDate < activeStart ? 1 : checkinDate.getDate()
      const displayEnd = checkoutDate > activeEnd ? daysInMonth + 1 : checkoutDate.getDate()
      const spanDays = Math.max(1, displayEnd - displayStart)

      const leftPos = (displayStart - 1) * CELL_WIDTH
      const widthSize = spanDays * CELL_WIDTH

      return (
        <div
          key={event.id}
          onClick={(e) => handleEventClick(event, e)}
          className={`absolute top-2 h-10 rounded-md border flex items-center px-2 select-none z-10 cursor-pointer shadow-sm text-xs font-semibold overflow-hidden whitespace-nowrap text-ellipsis hover:brightness-95 hover:scale-[1.01] active:scale-[0.99] transition-all`}
          style={{
            left: `${leftPos}px`,
            width: `${widthSize}px`,
            backgroundColor: event.is_calendar_block ? 'hsl(var(--destructive) / 0.1)' : color?.bg || 'hsl(var(--primary) / 0.1)',
            borderColor: event.is_calendar_block ? 'hsl(var(--destructive))' : color?.border || 'hsl(var(--primary))',
            color: event.is_calendar_block ? 'hsl(var(--destructive))' : color?.text || 'hsl(var(--primary))',
          }}
          title={`${event.title} (${event.villa_name} - ${event.nights} malam)`}
        >
          <span className="truncate">
            {event.is_calendar_block ? `Blocked: ${event.title}` : event.title}
          </span>
        </div>
      )
    })
  }

  return (
    <div className='flex flex-col h-full bg-background select-none border border-border shadow-sm overflow-hidden'>
      {/* ── Header Toolbar ── */}
      <div className='flex flex-col lg:flex-row gap-4 justify-between lg:items-center px-6 py-4 border-b border-border bg-muted'>
        <span className='text-lg font-bold tracking-tight text-foreground'>
          {firstDayOfMonth.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}
        </span>
        <div className='flex items-center gap-2'>
          <Button
            size='sm'
            variant='outline'
            onClick={() => navigate('/calendar/block')}
            className="shadow-sm border-border"
          >
            <CalendarPlus className='h-4 w-4 mr-1.5 text-muted-foreground' />
            Block Calendar
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={() => navigate('/calendar/update-price')}
            className="shadow-sm border-border"
          >
            <Wallet className='h-4 w-4 mr-1.5 text-muted-foreground' />
            Update Harga
          </Button>
        </div>
      </div>

      {/* ── Timeline Grid Scroll Area ── */}
      <div className='flex-1 overflow-auto nyumput max-h-[70vh]'>
        <div className="min-w-max flex flex-col">

          {/* Grid X Header (Days) */}
          <div className="flex border-b border-border bg-muted sticky top-0 z-30">
            {/* Left corner spacer */}
            <div className="w-72 min-w-[288px] border-r border-border p-4 font-bold text-xs tracking-wider uppercase text-muted-foreground flex items-center">
              Property & Unit
            </div>

            {/* Days horizontal columns */}
            <div className="flex">
              {daysOfMonth.map((d) => (
                <div
                  key={d.day}
                  className={`w-14 min-w-[56px] h-14 flex flex-col items-center justify-center border-r border-border text-center select-none ${d.isToday ? 'bg-primary/10 text-primary font-bold' : ''
                    } ${d.isWeekend ? 'bg-muted/30' : ''}`}
                >
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">{d.dayOfWeek}</span>
                  <span className="text-sm font-semibold">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Grid Rows (Property -> Unit Groups) */}
          <div className="flex flex-col bg-background">
            {filteredProperties.map((villa) => {
              const propColor = villaColorMap.get(String(villa.id))

              return (
                <React.Fragment key={villa.id}>
                  {/* Property Header Row */}
                  <div className="flex border-b border-border bg-muted/10 sticky z-10">
                    <div className="w-72 min-w-[288px] border-r border-border p-3 flex items-center font-bold text-sm text-foreground bg-muted/30">
                      <span className="truncate">{villa.nama_villa}</span>
                    </div>
                    <div className="flex-1 h-11 bg-muted/5" style={{ width: `${daysInMonth * CELL_WIDTH}px` }} />
                  </div>

                  {/* Property Units Rows */}
                  {((villa.units && villa.units.length > 0)
                    ? villa.units
                    : [{ id: villa.id, name: villa.nama_villa || 'Unit Utama', max_guests: villa.kapasitas || 2, is_primary: true }]
                  ).map((unit: any) => (
                    <div key={unit.id} className="flex border-b border-border hover:bg-muted/10 group">
                      {/* Unit Column Title */}
                      <div className="w-72 min-w-[288px] border-r border-border p-3 pl-6 flex flex-col justify-center">
                        <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {unit.name}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
                          <Users size={11} />
                          <span>Max {unit.max_guests || 2} tamu</span>
                          {unit.is_primary && (
                            <span className="ml-1 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 px-1 py-0.5 rounded text-[8px] font-bold uppercase">
                              Primary
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Timeline Day Slots with absolute reservation elements */}
                      <div className="relative flex" style={{ width: `${daysInMonth * CELL_WIDTH}px` }}>
                        {daysOfMonth.map((d) => (
                          <div
                            key={d.day}
                            onClick={() => navigate(`/calendar/block?unit_id=${unit.id}&property_id=${villa.id}`)}
                            className={`w-14 min-w-[56px] h-14 border-r border-border cursor-pointer transition-colors hover:bg-muted/20 ${d.isWeekend ? 'bg-muted/5' : ''
                              }`}
                          />
                        ))}

                        {/* Absolutely positioned occupancy/booking bars */}
                        {renderTimelineBars(unit.id, propColor, villa.id)}
                      </div>
                    </div>
                  ))}
                </React.Fragment>
              )
            })}

            {filteredProperties.length === 0 && (
              <div className="p-8 text-center text-muted-foreground bg-background">
                Tidak ada villa yang dipilih dalam filter.
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Event Detail Dialog */}
      <Dialog open={eventDetailOpen} onOpenChange={setEventDetailOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold tracking-tight">
              {selectedEvent?.is_calendar_block ? 'Calendar Block' : 'Detail Reservasi'}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs mt-1 text-muted-foreground">
              {selectedEvent?.booking_code}
            </DialogDescription>
          </DialogHeader>
          {selectedEvent && (
            <div className='grid gap-4 py-4 text-sm text-foreground'>
              <div className='grid grid-cols-3 gap-2 border-b border-border/50 pb-2'>
                <span className='text-muted-foreground'>Villa / Properti</span>
                <span className='col-span-2 font-semibold text-primary'>{selectedEvent.villa_name}</span>
              </div>
              <div className='grid grid-cols-3 gap-2 border-b border-border/50 pb-2'>
                <span className='text-muted-foreground'>Nama Tamu</span>
                <span className='col-span-2 font-semibold'>{selectedEvent.title}</span>
              </div>
              <div className='grid grid-cols-3 gap-2 border-b border-border/50 pb-2'>
                <span className='text-muted-foreground'>Check-in</span>
                <span className='col-span-2 font-medium'>{formatDateDisplay(selectedEvent.start)}</span>
              </div>
              <div className='grid grid-cols-3 gap-2 border-b border-border/50 pb-2'>
                <span className='text-muted-foreground'>Check-out</span>
                <span className='col-span-2 font-medium'>{formatDateDisplay(selectedEvent.end)}</span>
              </div>
              <div className='grid grid-cols-3 gap-2 border-b border-border/50 pb-2'>
                <span className='text-muted-foreground'>Durasi</span>
                <span className='col-span-2 font-medium text-muted-foreground'>{selectedEvent.nights} malam</span>
              </div>
              {selectedEvent.total_price && (
                <div className='grid grid-cols-3 gap-2 border-b border-border/50 pb-2'>
                  <span className='text-muted-foreground'>Total Bayar</span>
                  <span className='col-span-2 font-bold text-emerald-600 dark:text-emerald-400'>
                    Rp {selectedEvent.total_price.toLocaleString('id-ID')}
                  </span>
                </div>
              )}
              {selectedEvent.phone && (
                <div className='grid grid-cols-3 gap-2 pb-1'>
                  <span className='text-muted-foreground'>No. Telepon</span>
                  <span className='col-span-2 font-mono'>{selectedEvent.phone}</span>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="flex items-center justify-between sm:justify-between w-full pt-2 border-t border-border/50">
            {selectedEvent?.is_calendar_block ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleUnblock}
                disabled={deletingBlock}
                className="gap-1.5"
              >
                {deletingBlock ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Block (Buka Tanggal)
                  </>
                )}
              </Button>
            ) : (
              <div />
            )}
            <Button variant='outline' size="sm" onClick={() => setEventDetailOpen(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CalendarEventComponent
