import React from 'react';
import { format } from 'date-fns';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Home, 
  AlertCircle, 
  Mail, 
  Search, 
  CreditCard,
  HelpCircle
} from 'lucide-react';

export interface ReservationEvent {
  event_type: string;
  aggregate_type: string;
  occurred_at: string;
  note: string | null;
  actor_type: string;
  actor_name: string | null;
}

interface BookingTimelineProps {
  events: ReservationEvent[];
}

export default function BookingTimeline({ events }: BookingTimelineProps) {
  if (!events || events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center border rounded-lg bg-muted/20 border-dashed">
        <HelpCircle className="h-8 w-8 text-muted-foreground mb-2 animate-pulse" />
        <p className="text-sm font-medium text-muted-foreground">Belum ada riwayat aktivitas untuk booking ini.</p>
      </div>
    );
  }

  const getEventConfig = (type: string) => {
    switch (type) {
      case 'reservation_created':
      case 'request_submitted':
        return {
          label: 'Booking Diajukan',
          icon: Search,
          color: 'text-blue-500',
          borderColor: 'border-blue-500',
        };
      case 'reservation_confirmed':
      case 'reservation_auto_confirmed':
      case 'request_approved':
        return {
          label: 'Booking Dikonfirmasi',
          icon: CheckCircle2,
          color: 'text-green-500',
          borderColor: 'border-green-500',
        };
      case 'reservation_cancelled':
      case 'request_cancelled':
      case 'billing_cancelled':
        return {
          label: 'Booking Dibatalkan',
          icon: XCircle,
          color: 'text-red-500',
          borderColor: 'border-red-500',
        };
      case 'request_rejected':
        return {
          label: 'Booking Ditolak',
          icon: XCircle,
          color: 'text-red-500',
          borderColor: 'border-red-500',
        };
      case 'request_expired':
        return {
          label: 'Booking Kedaluwarsa',
          icon: Clock,
          color: 'text-gray-500',
          borderColor: 'border-gray-500',
        };
      case 'payment_initiated':
        return {
          label: 'Menunggu Pembayaran',
          icon: CreditCard,
          color: 'text-yellow-500',
          borderColor: 'border-yellow-500',
        };
      case 'payment_settled':
      case 'payment_confirmed':
        return {
          label: 'Pembayaran Berhasil & Lunas',
          icon: CheckCircle2,
          color: 'text-green-600',
          borderColor: 'border-green-600',
        };
      case 'payment_failed':
        return {
          label: 'Pembayaran Gagal',
          icon: XCircle,
          color: 'text-red-500',
          borderColor: 'border-red-500',
        };
      case 'payment_expired':
        return {
          label: 'Sesi Pembayaran Kedaluwarsa',
          icon: Clock,
          color: 'text-red-400',
          borderColor: 'border-red-400',
        };
      case 'guest_checked_in':
        return {
          label: 'Tamu Check-In',
          icon: Home,
          color: 'text-indigo-500',
          borderColor: 'border-indigo-500',
        };
      case 'guest_checked_out':
        return {
          label: 'Tamu Check-Out',
          icon: Home,
          color: 'text-purple-500',
          borderColor: 'border-purple-500',
        };
      case 'guest_no_show':
        return {
          label: 'Tamu Tidak Datang (No-Show)',
          icon: AlertCircle,
          color: 'text-amber-500',
          borderColor: 'border-amber-500',
        };
      case 'billing_created':
        return {
          label: 'Tagihan Dibuat',
          icon: Clock,
          color: 'text-sky-500',
          borderColor: 'border-sky-500',
        };
      case 'billing_email_sent':
        return {
          label: 'Email Tagihan Dikirim',
          icon: Mail,
          color: 'text-sky-500',
          borderColor: 'border-sky-500',
        };
      case 'confirmation_email_sent':
        return {
          label: 'Email Konfirmasi Dikirim',
          icon: Mail,
          color: 'text-teal-500',
          borderColor: 'border-teal-500',
        };
      case 'receipt_email_sent':
        return {
          label: 'Email Kwitansi Dikirim',
          icon: Mail,
          color: 'text-emerald-500',
          borderColor: 'border-emerald-500',
        };
      case 'admin_note_added':
        return {
          label: 'Catatan Admin Ditambahkan',
          icon: AlertCircle,
          color: 'text-amber-500',
          borderColor: 'border-amber-500',
        };
      default:
        return {
          label: type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          icon: AlertCircle,
          color: 'text-muted-foreground',
          borderColor: 'border-muted-foreground',
        };
    }
  };

  return (
    <div className="relative border-l-2 border-muted pl-6 ml-4 space-y-6 py-2">
      {events.map((event, index) => {
        const config = getEventConfig(event.event_type);
        const IconComponent = config.icon;
        
        return (
          <div key={index} className="relative animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Timeline dot/icon */}
            <div className={`absolute -left-[37px] top-0.5 rounded-full p-1.5 bg-background border-2 ${config.borderColor} shadow-sm`}>
              <IconComponent className={`h-4 w-4 ${config.color}`} />
            </div>

            {/* Event Info */}
            <div className="flex flex-col space-y-1 bg-card hover:bg-muted/5 p-3 rounded-lg border border-transparent hover:border-muted/30 transition-all duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                  {config.label}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {format(new Date(event.occurred_at), 'dd MMM yyyy, HH:mm')}
                </span>
              </div>
              
              {event.note && (
                <p className="text-sm text-muted-foreground/90 bg-muted/30 dark:bg-muted/10 px-3 py-2 rounded-md border border-muted/20 mt-1 whitespace-pre-line leading-relaxed">
                  {event.note}
                </p>
              )}

              {event.actor_name && event.actor_name !== 'system' && (
                <span className="text-[11px] text-muted-foreground/75 font-medium self-start bg-muted/40 px-2 py-0.5 rounded-full mt-1.5">
                  Oleh: {event.actor_name} ({event.actor_type})
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
