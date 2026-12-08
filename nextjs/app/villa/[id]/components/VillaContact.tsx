'use client';

import React, { useState, useEffect } from 'react';
import { MessageCircle, Phone, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { fetchAvailableAdmins, getFallbackAdmins } from '@/app/lib/booking-admins';

interface Admin {
  id: string;
  name: string;
  phone: string;
  whatsappUrl: string;
}

interface VillaContactProps {
  villaName?: string;
  /** Optional override — jika tidak diberikan, akan pakai data dari messages */
  admins?: Admin[];
}

export const VillaContact = ({ villaName, admins }: VillaContactProps) => {
  const [dynamicAdmins, setDynamicAdmins] = useState<Admin[]>(admins || []);

  useEffect(() => {
    if (admins && admins.length > 0) {
      setDynamicAdmins(admins);
      return;
    }
    fetchAvailableAdmins()
      .then((dynamic) => {
        if (dynamic.length > 0) setDynamicAdmins(dynamic);
        else setDynamicAdmins(getFallbackAdmins());
      })
      .catch(() => setDynamicAdmins(getFallbackAdmins()));
  }, [admins]);

  const adminList = dynamicAdmins;

  if (!adminList || adminList.length === 0) return null;

  const buildWhatsAppMessage = (admin: Admin) => {
    const text = villaName
      ? `Halo admin, saya ingin informasi tentang *${villaName}*. Bisa bantu saya?`
      : `Halo admin, saya ingin tanya informasi villa. Bisa bantu saya?`;
    return `${admin.whatsappUrl}?text=${encodeURIComponent(text)}`;
  };

  return (
    <Card className="border-2 shadow-md overflow-hidden">
      {/* Header dengan gradient */}
      <CardHeader className="pb-3 bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b">
        <CardTitle className="flex items-center gap-2 text-lg">
          <MessageCircle className="w-5 h-5 text-green-600" />
          <span>Hubungi Admin</span>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Chat langsung untuk informasi & booking villa ini
        </p>
      </CardHeader>

      <CardContent className="p-4 space-y-3">
        {adminList.map((admin) => (
          <div
            key={admin.id}
            className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
          >
            {/* Info admin */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm leading-tight">{admin.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3" />
                  <span>{admin.phone}</span>
                </p>
              </div>
            </div>

            {/* Tombol WA */}
            <Button
              asChild
              size="sm"
              className="shrink-0 bg-green-600 hover:bg-green-700 text-white gap-1.5"
            >
              <a
                href={buildWhatsAppMessage(admin)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat ${admin.name} via WhatsApp`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </Button>
          </div>
        ))}

        {/* Catatan kecil */}
        <p className="text-xs text-muted-foreground text-center pt-1">
          Jam operasional: Senin–Minggu 07.00–23.00 WIB
        </p>
      </CardContent>
    </Card>
  );
};

export default VillaContact;
