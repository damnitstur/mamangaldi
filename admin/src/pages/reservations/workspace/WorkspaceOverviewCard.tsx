import { Reservation } from '@/types/booking';
import { Home } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from './WorkspaceUtils';

interface WorkspaceOverviewCardProps {
  reservation: Reservation;
  t: any; // i18n titles
}

export function WorkspaceOverviewCard({ reservation, t }: WorkspaceOverviewCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center gap-2">
          <Home className="w-5 h-5 text-muted-foreground" />
          <CardTitle className="text-lg">{t.overview.title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-4">
          {/* Guest */}
          <div>
            <p className="text-sm font-medium text-muted-foreground">{t.overview.guest}</p>
            <p className="text-base font-semibold">{reservation.guest_name}</p>
            <p className="text-sm text-muted-foreground">{reservation.guest_count} {t.overview.pax}</p>
            <div className="mt-2 text-sm space-y-0.5">
              {reservation.customer_email && <p>{reservation.customer_email}</p>}
              {reservation.customer_phone && <p>{reservation.customer_phone}</p>}
            </div>
          </div>

          {/* Stay */}
          <div>
            <p className="text-sm font-medium text-muted-foreground">{t.overview.stay}</p>
            <p className="text-base font-medium">{reservation.property?.name || '-'}</p>
            <div className="mt-2 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">{t.overview.checkin}</p>
                <p className="text-sm font-medium">{formatDate(reservation.checkin_date as string)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t.overview.checkout}</p>
                <p className="text-sm font-medium">{formatDate(reservation.checkout_date as string)}</p>
              </div>
            </div>
            {reservation.nights && (
              <p className="text-xs text-muted-foreground mt-2">{reservation.nights} {t.overview.nights}</p>
            )}
          </div>
        </div>

        {/* Footer row */}
        <div className="mt-6 pt-4 border-t flex justify-between items-center text-sm">
          <div>
            <span className="text-muted-foreground mr-2">{t.overview.code}</span>
            <span className="font-mono font-bold">{reservation.booking_code}</span>
          </div>
          {reservation.source && (
            <div>
              <span className="text-muted-foreground mr-2">{t.overview.source}</span>
              <span className="capitalize">{reservation.source.replace(/_/g, ' ')}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
