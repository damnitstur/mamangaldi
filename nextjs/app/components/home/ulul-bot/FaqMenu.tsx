'use client';

import { BookOpen, Clock, AlertTriangle, ArrowLeft, Calendar, RefreshCcw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FaqMenuProps {
  askedQuestions: string[];
  onAskBooking: () => void;
  onAskCheckin: () => void;
  onAskAlcohol: () => void;
  onAskReschedule: () => void;
  onAskCancelRefund: () => void;
  onAskAntiScam: () => void;
  onBack: () => void;
  t: (key: string) => string;
}

export default function FaqMenu({
  askedQuestions,
  onAskBooking,
  onAskCheckin,
  onAskAlcohol,
  onAskReschedule,
  onAskCancelRefund,
  onAskAntiScam,
  onBack,
  t,
}: FaqMenuProps) {
  return (
    <div className="space-y-1.5 flex flex-col">
      <div className="max-h-[140px] overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
        {!askedQuestions.includes('booking') && (
          <Button
            variant="outline"
            onClick={onAskBooking}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {t('qBookingGuide')}
          </Button>
        )}
        {!askedQuestions.includes('checkin') && (
          <Button
            variant="outline"
            onClick={onAskCheckin}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <Clock className="w-3.5 h-3.5" />
            {t('qCheckinRules')}
          </Button>
        )}
        {!askedQuestions.includes('reschedule') && (
          <Button
            variant="outline"
            onClick={onAskReschedule}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <Calendar className="w-3.5 h-3.5" />
            {t('qReschedule')}
          </Button>
        )}
        {!askedQuestions.includes('cancelRefund') && (
          <Button
            variant="outline"
            onClick={onAskCancelRefund}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            {t('qCancelRefund')}
          </Button>
        )}
        {!askedQuestions.includes('alcohol') && (
          <Button
            variant="outline"
            onClick={onAskAlcohol}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {t('qAlcoholBan')}
          </Button>
        )}
        {!askedQuestions.includes('antiScam') && (
          <Button
            variant="outline"
            onClick={onAskAntiScam}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {t('qAntiScam')}
          </Button>
        )}
      </div>
      <Button
        variant="ghost"
        size="xs"
        type="button"
        onClick={onBack}
        className="w-full font-semibold text-[10px] text-muted-foreground hover:text-foreground flex items-center justify-center gap-1 shrink-0"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {t('backToMenu')}
      </Button>
    </div>
  );
}
