'use client';

import { MessageCircle, ChevronRight, RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AdminContactListProps {
  admins: any[];
  loadingAdmins: boolean;
  onContactAdmin: (admin: any) => void;
  onBack: () => void;
  onReset: () => void;
  t: (key: string) => string;
}

export default function AdminContactList({
  admins,
  loadingAdmins,
  onContactAdmin,
  onBack,
  onReset,
  t,
}: AdminContactListProps) {
  return (
    <div className="space-y-2">
      {loadingAdmins ? (
        <div className="text-center py-4 text-xs text-muted-foreground flex items-center justify-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
          {t('loadingAdmins')}
        </div>
      ) : (
        <div className="max-h-[140px] overflow-y-auto space-y-1.5 pr-0.5 scrollbar-thin">
          {admins.map((admin) => (
            <Button
              key={admin.id}
              variant="outline"
              onClick={() => onContactAdmin(admin)}
              className="w-full justify-between text-xs font-semibold p-2.5 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground px-3 py-2 text-left h-auto"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold leading-tight">{admin.name}</p>
                  <p className="text-[9px] font-semibold text-emerald-500 dark:text-emerald-400 leading-tight">{t('adminOnlineStatus')}</p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground rtl:rotate-180 shrink-0" />
            </Button>
          ))}
        </div>
      )}
      
      <div className="flex gap-2 pt-1 border-t border-border">
        <Button
          variant="secondary"
          size="xs"
          onClick={onBack}
          className="flex-1 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5"
        >
          <ArrowLeft className="w-3 h-3" />
          {t('backBtn')}
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={onReset}
          className="flex-1 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <RefreshCw className="w-3 h-3" />
          {t('restartBtn')}
        </Button>
      </div>
    </div>
  );
}
