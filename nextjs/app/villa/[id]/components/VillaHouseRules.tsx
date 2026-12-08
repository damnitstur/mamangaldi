'use client';

import React from 'react';
import { Dog, Cigarette, PartyPopper, StickyNote, AlertTriangle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface VillaHouseRulesProps {
  /** house_rules dari CMS (property_details.house_rules) */
  houseRules?: string | null;
  /** cancellation_policy dari CMS */
  cancellationPolicy?: string | null;
  /** checkin_time dari operations */
  checkinTime?: string | null;
  /** checkout_time dari operations */
  checkoutTime?: string | null;
  /** policy flags dari details (saat ini belum ada kolomnya di backend) */
  petsAllowed?: boolean | null;
  smokingAllowed?: boolean | null;
  eventsAllowed?: boolean | null;
  /** additional_notes dari details */
  additionalNotes?: string | null;
}

const EMPTY = 'belum diisi';

function isFilled(value?: string | null): value is string {
  return !!value && value.trim() !== '' && value.trim() !== '-';
}

export const VillaHouseRules = ({
  houseRules,
  cancellationPolicy,
  checkinTime,
  checkoutTime,
  petsAllowed,
  smokingAllowed,
  eventsAllowed,
  additionalNotes,
}: VillaHouseRulesProps) => {
  const hasFlags = petsAllowed != null || smokingAllowed != null || eventsAllowed != null;

  return (
    <div className="space-y-6">
      <span className="text-xl font-heading">Peraturan Villa</span>

      {/* Peraturan & ketentuan menginap — murni dari backend */}
      <div>
        <p className="text-sm font-semibold text-muted-foreground pb-2">
          Peraturan & Ketentuan Menginap
        </p>
        <p className={`text-sm whitespace-pre-line leading-relaxed ${isFilled(houseRules) ? 'text-muted-foreground' : 'text-muted-foreground italic'}`}>
          {isFilled(houseRules) ? houseRules : EMPTY}
        </p>
      </div>

      {/* Jam check-in / check-out */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-muted-foreground text-xs font-medium">Check-in</span>
          </div>
          <span className={`font-semibold text-xs sm:text-sm text-right ${isFilled(checkinTime) ? 'text-foreground' : 'text-muted-foreground italic'}`}>
            {isFilled(checkinTime) ? `Pukul ${checkinTime} WIB` : EMPTY}
          </span>
        </div>
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-muted-foreground text-xs font-medium">Check-out</span>
          </div>
          <span className={`font-semibold text-xs sm:text-sm text-right ${isFilled(checkoutTime) ? 'text-foreground' : 'text-muted-foreground italic'}`}>
            {isFilled(checkoutTime) ? `Pukul ${checkoutTime} WIB` : EMPTY}
          </span>
        </div>
      </div>

      {/* Policy flags */}
      <div>
        <p className="text-sm font-semibold text-muted-foreground pb-2">Kebijakan Properti</p>
        {hasFlags ? (
          <div className="flex overflow-x-auto scrollbar-hide gap-2 pt-1">
            {petsAllowed != null && (
              <Badge variant={petsAllowed ? 'secondary' : 'destructive'} className="gap-1 text-xs">
                <Dog className="w-3.5 h-3.5" />
                {petsAllowed ? 'Hewan Peliharaan Boleh' : 'Tidak Boleh Bawa Hewan'}
              </Badge>
            )}
            {smokingAllowed != null && (
              <Badge variant={smokingAllowed ? 'secondary' : 'destructive'} className="gap-1 text-xs">
                <Cigarette className="w-3.5 h-3.5" />
                {smokingAllowed ? 'Area Merokok Tersedia' : 'Area Bebas Rokok'}
              </Badge>
            )}
            {eventsAllowed != null && (
              <Badge variant={eventsAllowed ? 'secondary' : 'destructive'} className="gap-1 text-xs">
                <PartyPopper className="w-3.5 h-3.5" />
                {eventsAllowed ? 'Acara / Gathering Boleh' : 'Tidak untuk Acara'}
              </Badge>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground italic">{EMPTY}</p>
        )}
      </div>

      {/* Kebijakan pembatalan */}
      <div>
        <div className="pb-2">
          <div className="flex items-center gap-2 text-xl font-heading">
            <AlertTriangle className="w-4 h-4" />
            Kebijakan Pembatalan
          </div>
        </div>
        <p className={`text-sm whitespace-pre-line leading-relaxed ${isFilled(cancellationPolicy) ? 'text-muted-foreground' : 'text-muted-foreground italic'}`}>
          {isFilled(cancellationPolicy) ? cancellationPolicy : EMPTY}
        </p>
      </div>

      {/* Catatan admin */}
      <div>
        <div className="pb-2">
          <div className="flex items-center gap-2 text-xl font-heading">
            <StickyNote className="w-4 h-4" />
            Catatan Admin
          </div>
        </div>
        <p className={`text-sm whitespace-pre-line leading-relaxed ${isFilled(additionalNotes) ? 'text-muted-foreground' : 'text-muted-foreground italic'}`}>
          {isFilled(additionalNotes) ? additionalNotes : EMPTY}
        </p>
      </div>
    </div>
  );
};

export default VillaHouseRules;
