import React, { useState } from 'react';
import { SuccessPageProps } from '@/types/booking';
import { CheckCircle2, Copy, Check, ArrowRight } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

/**
 * SuccessPage - Premium Booking Success Confirmation
 * All text comes from `contents` prop (sourced from bookingContent.json)
 */
const SuccessPage: React.FC<SuccessPageProps> = ({
  booking,
  bookingCode,
  contents,
}) => {
  const [copied, setCopied] = useState(false);

  const t = (key: string, fallback = ''): string => {
    if (!contents) return fallback;
    const keys = key.split('.');
    let value: any = contents;
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined || value === null) return fallback;
    }
    return value || fallback;
  };

  const handleCopy = () => {
    if (bookingCode) {
      navigator.clipboard.writeText(bookingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isPaid = booking?.payment_status === 'paid' || booking?.payment_status === 'skipped';
  const whatsappUrl = booking?.whatsapp_url;
  const adminName = booking?.admin_name || 'Admin';

  const title = isPaid
    ? t('success.title_paid', 'Pembayaran Berhasil!')
    : t('success.title_created', 'Booking Berhasil Dibuat!');

  const bodyText = isPaid
    ? t('success.body_paid', 'Kami telah menerima pembayaran Anda')
    : t('success.body_created', 'Tim kami sedang memproses data pemesanan Anda');

  return (
    <div className="flex flex-col items-center justify-center p-6 sm:p-10 space-y-8 animate-in fade-in zoom-in duration-500">

      {/* Success Animation & Header */}
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="relative">
          <div className="absolute inset-0 bg-green-500/20 rounded-full blur-xl animate-pulse"></div>
          <div className="bg-gradient-to-tr from-green-500 to-green-400 p-3 rounded-full text-white shadow-lg relative z-10">
            <CheckCircle2 className="h-12 w-12" strokeWidth={2.5} />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300">
            {title}
          </h2>
          <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
            {t('success.thanks_prefix', 'Terima kasih telah mempercayakan liburan Anda bersama kami.')}{' '}
            {bodyText}.
          </p>
        </div>
      </div>

      {/* Booking Code Card */}
      <div className="w-full max-w-sm bg-gradient-to-b from-card to-muted/30 border border-border shrink-0 rounded-2xl p-6 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
        <div className="relative z-10 flex flex-col items-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t('success.booking_code_label', 'Kode Booking Anda')}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-base font-black text-foreground tracking-widest font-mono">
              {bookingCode}
            </span>
          </div>
          <button
            onClick={handleCopy}
            className="mt-2 flex items-center gap-1.5 px-4 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-full text-xs font-semibold transition-colors focus:ring-2 focus:ring-primary/30"
          >
            {copied ? (
              <><Check className="w-3.5 h-3.5" /> {t('success.copied_btn', 'Disalin!')}</>
            ) : (
              <><Copy className="w-3.5 h-3.5" /> {t('success.copy_btn', 'Salin Kode')}</>
            )}
          </button>
        </div>
      </div>

      {/* Action Area */}
      <div className="w-full max-w-sm flex flex-col items-center space-y-5 pt-4">
        {whatsappUrl ? (
          <div className="w-full space-y-3 text-center">
            <p className="text-sm text-muted-foreground font-medium">
              {t('success.next_step_label', 'Langkah Selanjutnya:')}
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative w-full flex items-center justify-between px-6 py-4 bg-[#25D366] hover:bg-[#20BE5C] text-white rounded-xl font-bold shadow-lg shadow-[#25D366]/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <FaWhatsapp className="w-6 h-6" />
                <span className="text-left leading-tight">
                  <span className="block text-sm font-semibold opacity-90">
                    {t('success.whatsapp_chat_prefix', 'Chat dengan')} {adminName}
                  </span>
                  <span className="block text-lg">
                    {t('success.whatsapp_chat_btn', 'Konfirmasi Via WhatsApp')}
                  </span>
                </span>
              </div>
              <ArrowRight className="w-5 h-5 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </a>
          </div>
        ) : (
          <p className="text-sm text-center text-muted-foreground max-w-xs px-4 py-3 bg-muted rounded-lg border border-border">
            {t('success.no_whatsapp_note', 'Harap simpan kode pemesanan ini secara rahasia dan tunggu staf kami menghubungi Anda.')}
          </p>
        )}
      </div>

    </div>
  );
};

export default SuccessPage;
