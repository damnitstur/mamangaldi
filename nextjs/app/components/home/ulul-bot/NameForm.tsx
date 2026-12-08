'use client';

import React from 'react';
import { User, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NameFormProps {
  userName: string;
  setUserName: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  t: (key: string) => string;
}

export default function NameForm({
  userName,
  setUserName,
  onSubmit,
  t,
}: NameFormProps) {
  return (
    <form onSubmit={onSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <input
          type="text"
          required
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          placeholder={t('namePlaceholder')}
          className="w-full bg-background border border-input rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring text-foreground shadow-inner"
        />
        <User className="absolute end-3 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
      </div>
      <Button
        type="submit"
        disabled={!userName.trim()}
        size="icon"
        className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow h-8 w-8 shrink-0 border-0"
      >
        <Send className="w-3.5 h-3.5 rtl:rotate-180" />
      </Button>
    </form>
  );
}
