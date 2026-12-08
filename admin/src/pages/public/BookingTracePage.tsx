import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Search, AlertCircle, Calendar, User, Home, CheckCircle2, Clock, XCircle, Mail, KeyRound, ArrowLeft } from 'lucide-react';
import { publicBookingApi } from '@/api/PublicBookingApiClient';
import PublicLayout from '@/components/layouts/PublicLayout';
import { format } from 'date-fns';
import content from '@/content/public/pages.json';
import { useSearchParams } from 'react-router-dom';
import BookingTimeline from '@/components/BookingTimeline';

const t = content.bookingTrace;

export default function BookingTracePage() {
  const [searchParams] = useSearchParams();
  const [bookingCode, setBookingCode] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'input' | 'otp' | 'verified'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [booking, setBooking] = useState<any>(null);

  // Pre-fill bookingCode and check sessionStorage on mount
  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (codeParam) {
      setBookingCode(codeParam);
      
      const stored = sessionStorage.getItem(`booking_trace_${codeParam}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.email && parsed.booking) {
            setEmail(parsed.email);
            setBooking(parsed.booking);
            setStep('verified');
          }
        } catch (err) {
          // ignore invalid json
        }
      }
    }
  }, [searchParams]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingCode || !email) return;

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);
      
      const response = await publicBookingApi.sendOtp(bookingCode, email);
      if (response.success) {
        setSuccessMessage(response.message);
        setStep('otp');
      } else {
        setError(response.message || 'Gagal mengirim OTP.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Kode booking atau email tidak cocok.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return;

    try {
      setLoading(true);
      setError(null);
      
      const response = await publicBookingApi.verifyOtp(bookingCode, email, otp);
      if (response.success) {
        setBooking(response.data);
        setStep('verified');
        
        // Save verification to sessionStorage so refreshes don't re-prompt OTP
        sessionStorage.setItem(`booking_trace_${bookingCode}`, JSON.stringify({
          email,
          booking: response.data
        }));
      } else {
        setError(response.message || 'Kode OTP salah atau kedaluwarsa.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal memverifikasi OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (bookingCode) {
      sessionStorage.removeItem(`booking_trace_${bookingCode}`);
    }
    setBookingCode('');
    setEmail('');
    setOtp('');
    setStep('input');
    setError(null);
    setSuccessMessage(null);
    setBooking(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
      case 'approved':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'cancelled':
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-blue-500" />;
    }
  };

  return (
    <PublicLayout>
      <div className="flex flex-col items-center min-h-[80vh] py-12 px-4">
        {step === 'input' && (
          <Card className="w-full max-w-md shadow-md border bg-card">
            <CardHeader>
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                <Search className="h-6 w-6 text-primary" />
                {t.heading}
              </CardTitle>
              <CardDescription>
                {t.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Kode Booking</label>
                  <div className="relative">
                    <Input 
                      placeholder={t.searchPlaceholder}
                      value={bookingCode}
                      onChange={(e) => setBookingCode(e.target.value)}
                      className="pl-10"
                      required
                    />
                    <Search className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Email Pemesan</label>
                  <div className="relative">
                    <Input 
                      type="email"
                      placeholder="contoh@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                    <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                  </div>
                </div>

                <Button type="submit" className="w-full mt-4" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Minta Kode OTP
                </Button>
              </form>

              {error && (
                <Alert variant="destructive" className="mt-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{content.shared.errorTitle}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {step === 'otp' && (
          <Card className="w-full max-w-md shadow-md border bg-card">
            <CardHeader>
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                <KeyRound className="h-6 w-6 text-primary" />
                Verifikasi OTP
              </CardTitle>
              <CardDescription>
                Masukkan 6 digit kode OTP yang kami kirimkan ke email <strong>{email}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Kode OTP</label>
                  <Input 
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="text-center text-2xl tracking-[1em] font-mono h-14"
                    required
                  />
                </div>

                <Button type="submit" className="w-full mt-2" disabled={loading || otp.length !== 6}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Verifikasi & Tampilkan
                </Button>
              </form>

              <div className="flex justify-between items-center mt-6 text-sm">
                <button 
                  onClick={handleSendOtp} 
                  disabled={loading}
                  className="text-primary hover:underline font-medium disabled:opacity-50"
                >
                  Kirim Ulang OTP
                </button>
                <button 
                  onClick={handleReset} 
                  disabled={loading}
                  className="text-muted-foreground hover:text-foreground flex items-center gap-1 font-medium"
                >
                  <ArrowLeft className="h-4 w-4" /> Kembali
                </button>
              </div>

              {error && (
                <Alert variant="destructive" className="mt-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{content.shared.errorTitle}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {successMessage && (
                <Alert className="mt-6 border-green-500 bg-green-500/10 text-green-600">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertDescription>{successMessage}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {step === 'verified' && booking && (
          <div className="w-full max-w-2xl space-y-4">
            <Card className="shadow-md border bg-card animate-in fade-in slide-in-from-bottom-4 duration-500">
              <CardHeader className="border-b pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl font-bold">{booking.booking_code}</CardTitle>
                    <CardDescription>{t.resultLabels.createdAt} {format(new Date(booking.created_at), 'dd MMM yyyy')}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-full">
                    {getStatusIcon(booking.status)}
                    <span className="font-semibold capitalize">{booking.status}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-full">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">{t.resultLabels.guest}</p>
                        <p className="font-medium">{booking.guest_name}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-full">
                        <Home className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">{t.resultLabels.villa}</p>
                        <p className="font-medium">{booking.villa?.nama_villa || booking.villa_name}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-full">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">{t.resultLabels.checkin}</p>
                        <p className="font-medium">{format(new Date(booking.checkin_date), 'EEEE, dd MMM yyyy')}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-full">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">{t.resultLabels.checkout}</p>
                        <p className="font-medium">{format(new Date(booking.checkout_date), 'EEEE, dd MMM yyyy')}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {booking.notes && (
                  <div className="mt-6 border-t pt-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{t.resultLabels.notes}</p>
                    <p className="text-sm italic">{booking.notes}</p>
                  </div>
                )}
              </CardContent>
              <CardFooter className="bg-muted/50 flex justify-between">
                <p className="text-xs text-muted-foreground">{t.footer.helpText}</p>
                {booking.status === 'confirmed' && (
                  <Button size="sm" variant="outline">{t.footer.downloadInvoice}</Button>
                )}
              </CardFooter>
            </Card>

            <Card className="shadow-md border bg-card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="border-b pb-4 mb-6">
                <h3 className="text-lg font-bold text-foreground">Timeline & Progress Booking</h3>
                <p className="text-sm text-muted-foreground">Riwayat aktivitas dan status perjalanan booking Anda.</p>
              </div>
              <BookingTimeline events={booking.events || []} />
            </Card>

            <div className="flex justify-center">
              <Button variant="outline" onClick={handleReset}>
                Cari Booking Lain
              </Button>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
