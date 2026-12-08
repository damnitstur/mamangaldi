import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Search, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { publicBookingApi } from '@/api/PublicBookingApiClient';
import PublicLayout from '@/components/layouts/PublicLayout';
import content from '@/content/public/pages.json';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
const t = content.cancelBooking;

export default function CancelBookingPage() {
  const [bookingCode, setBookingCode] = useState('');
  const [note, setNote] = useState('');
  const [step, setStep] = useState(1); // 1: Lookup, 2: Note/Submit, 3: Success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingData, setBookingData] = useState<any>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingCode) return;

    try {
      setLoading(true);
      setError(null);
      const response = await publicBookingApi.lookupCancelBooking(bookingCode);
      if (response.success) {
        setBookingData(response.data);
        setStep(2);
      } else {
        setError(response.message || t.errors.notFound);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || t.errors.lookupFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note || note.length < 10) {
      setError(t.steps.confirm.reasonValidation);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await publicBookingApi.submitCancelBooking(bookingCode, note);
      if (response.success) {
        setStep(3);
      } else {
        setError(response.message || t.errors.submitFailed);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || t.errors.submitError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex justify-center items-center min-h-[70vh]">
        <Card className="w-full max-w-md shadow-lg border-t-4 border-t-destructive">
          <CardHeader>
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              {t.heading}
            </CardTitle>
            <CardDescription>
              {t.description}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{content.shared.errorTitle}</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {step === 1 && (
              <form onSubmit={handleLookup} className="space-y-4">
                <FieldGroup> 
                  <FieldSet>
                  <FieldLabel>{t.steps.lookup.bookingCodeLabel}</FieldLabel>
                  <InputGroup>
                    <InputGroupInput  
                      placeholder={t.steps.lookup.bookingCodePlaceholder}
                      value={bookingCode}
                      onChange={(e) => setBookingCode(e.target.value)}
                      className="pr-10"
                      required
                    />
                     <InputGroupAddon><Search /></InputGroupAddon>
                  </InputGroup>
                
                </FieldSet>
                <Field >
                  <Button type="submit" className="w-full" variant="destructive" disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : t.steps.lookup.submitButton}
                </Button>
                </Field>
                </FieldGroup>
              </form>
            )}

            {step === 2 && bookingData && (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.steps.confirm.guestNameLabel}</span>
                    <span className="font-medium">{bookingData.guest_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.steps.confirm.checkinLabel}</span>
                    <span className="font-medium">{bookingData.checkin_date_formatted}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">{t.steps.confirm.reasonLabel}</label>
                  <Textarea 
                    placeholder={t.steps.confirm.reasonPlaceholder}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="min-h-[120px]"
                    required
                  />
                  <p className="text-xs text-muted-foreground">{t.steps.confirm.reasonMinLength}</p>
                </div>

                <div className="flex gap-3">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setStep(1)} disabled={loading}>
                    {t.steps.confirm.backButton}
                  </Button>
                  <Button type="submit" variant="destructive" className="flex-2" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <><Send className="mr-2 h-4 w-4" /> {t.steps.confirm.submitButton}</>}
                  </Button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div className="text-center py-6 space-y-4">
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
                <h3 className="text-xl font-bold">{t.steps.success.title}</h3>
                <p className="text-muted-foreground">
                  {t.steps.success.description}
                </p>
                <Button variant="outline" className="mt-4" onClick={() => window.location.href = '/'}>
                  {t.steps.success.backButton}
                </Button>
              </div>
            )}
          </CardContent>

          <CardFooter className="text-xs text-center justify-center text-muted-foreground">
            {content.shared.copyright.replace('{year}', String(new Date().getFullYear()))}
          </CardFooter>
        </Card>
      </div>
    </PublicLayout>
  );
}
