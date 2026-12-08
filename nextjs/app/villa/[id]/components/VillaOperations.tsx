'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Clock, LogIn, LogOut, User, Phone, MessageCircle, Key, DollarSign, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { fetchAvailableAdmins, getFallbackAdmins } from '@/app/lib/booking-admins';

interface Operations {
  checkin_time?: string | null;
  checkout_time?: string | null;
  operational_status?: string | null;
  pic_name?: string | null;
  pic_phone?: string | null;
  self_checkin?: boolean | null;
  checkin_method?: string | null;
  security_deposit?: number | null;
  cleaning_fee?: number | null;
}

interface AdminContact {
  id: string;
  name: string;
  phone: string;
  whatsappUrl: string;
}

interface VillaOperationsProps {
  operations?: Operations | null;
  villaName?: string;
  admins?: AdminContact[];
}

export const VillaOperations = ({ operations, villaName, admins }: VillaOperationsProps) => {
  const t = useTranslations('homepage.aboutUs.contact');
  const [defaultAdmins, setDefaultAdmins] = useState<AdminContact[]>(admins || []);

  // Fetch admin dari R2 JSON jika tidak dipass dari server
  useEffect(() => {
    if (admins && admins.length > 0) return;
    fetchAvailableAdmins()
      .then((dynamic) => {
        if (dynamic.length > 0) {
          setDefaultAdmins(dynamic);
        } else {
          setDefaultAdmins(getFallbackAdmins());
        }
      })
      .catch(() => setDefaultAdmins(getFallbackAdmins()));
  }, [admins]);

  const checkinTime = operations?.checkin_time || '14:00';
  const checkoutTime = operations?.checkout_time || '12:00';

  // Hanya gunakan kontak admin reservasi resmi (tidak menampilkan PIC di single page)
  const contacts: AdminContact[] = defaultAdmins;

  const buildWhatsAppUrl = (contact: AdminContact) => {
    const msg = villaName
      ? `Halo ${contact.name}, saya ingin informasi tentang *${villaName}*. Bisa bantu saya?`
      : `Halo ${contact.name}, saya ingin tanya informasi villa. Bisa bantu saya?`;
    return `${contact.whatsappUrl}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <Card className="border shadow-sm overflow-hidden">
      <CardHeader className="pb-3 border-b">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageCircle className="w-5 h-5 text-primary" />
          <span>Informasi Check-in & Kontak</span>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Check-in / Check-out times */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col items-center gap-1 p-3 rounded-lg bg-muted/40 text-center border border-border">
            <LogIn className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Check-in</span>
            <span className="font-bold">{checkinTime}</span>
          </div>
          <div className="flex flex-col items-center gap-1 p-3 rounded-lg bg-muted/40 text-center border border-border">
            <LogOut className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Check-out</span>
            <span className="font-bold">{checkoutTime}</span>
          </div>
        </div>

        {/* Self check-in & method */}
        {(operations?.self_checkin || operations?.checkin_method) && (
          <div className="flex items-center gap-2 flex-wrap">
            {operations.self_checkin && (
              <Badge variant="secondary" className="gap-1">
                <Key className="w-3 h-3" />
                Self Check-in
              </Badge>
            )}
            {operations.checkin_method && (
              <Badge variant="outline" className="gap-1 text-xs">
                <Sparkles className="w-3 h-3" />
                {operations.checkin_method}
              </Badge>
            )}
          </div>
        )}

        {/* Security deposit & cleaning fee */}
        {((operations?.security_deposit ?? 0) > 0 || (operations?.cleaning_fee ?? 0) > 0) && (
          <div className="space-y-2 text-sm">
            {(operations?.security_deposit ?? 0) > 0 && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <DollarSign className="w-4 h-4" />
                  <span>Security Deposit</span>
                </div>
                <span className="font-medium">
                  {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(operations!.security_deposit!)}
                </span>
              </div>
            )}
            {(operations?.cleaning_fee ?? 0) > 0 && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Sparkles className="w-4 h-4" />
                  <span>Biaya Kebersihan</span>
                </div>
                <span className="font-medium">
                  {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(operations!.cleaning_fee!)}
                </span>
              </div>
            )}
          </div>
        )}

        {contacts.length > 0 && <Separator />}

        {/* Kontak */}
        {contacts.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground font-medium">
              Chat admin untuk booking & info
            </p>
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm leading-tight">{contact.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" />
                      <span>{contact.phone}</span>
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  size="sm"
                  className="shrink-0 bg-green-600 hover:bg-green-700 text-white gap-1.5"
                >
                  <a
                    href={buildWhatsAppUrl(contact)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Chat ${contact.name} via WhatsApp`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span className="text-xs">WhatsApp</span>
                  </a>
                </Button>
              </div>
            ))}
            <p className="text-xs text-muted-foreground text-center pt-1">
              Jam operasional: Senin–Minggu 07.00–23.00 WIB
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default VillaOperations;
