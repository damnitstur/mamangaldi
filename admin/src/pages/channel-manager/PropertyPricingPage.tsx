import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  CalendarDays,
} from 'lucide-react';
import { OtaApiClient, RateCalendarEntry, DailyRate } from '@/api/OtaApiClient';
import { formatRupiah } from '@/utils/formatters';

const ota = new OtaApiClient();

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function dayBadgeVariant(dow: number): 'default' | 'secondary' | 'outline' {
  if (dow === 0 || dow === 6) return 'default';    // weekend
  if (dow === 5)              return 'secondary';  // friday
  return 'outline';                                 // weekday
}

export default function PropertyPricingPage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const propId   = parseInt(id!);

  const today = new Date().toISOString().slice(0, 10);
  const in30  = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const [rates, setRates]             = useState<RateCalendarEntry[]>([]);
  const [property, setProperty]       = useState<{ id: number; name: string } | null>(null);
  const [loading, setLoading]         = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [message, setMessage]         = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Simulator
  const [checkin, setCheckin]     = useState('');
  const [checkout, setCheckout]   = useState('');
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  const loadRates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ota.getRateCalendar(propId, today, in30);
      setRates(res.data ?? []);
      setProperty(res.property ?? null);
    } finally {
      setLoading(false);
    }
  }, [propId]);

  useEffect(() => { loadRates(); }, [loadRates]);

  const handleRecompute = async () => {
    setRecomputing(true);
    setMessage(null);
    try {
      const res = await ota.recomputeRates(propId);
      setMessage({ type: 'success', text: `Recomputed ${res.days} days successfully.` });
      await loadRates();
    } catch {
      setMessage({ type: 'error', text: 'Recompute failed.' });
    } finally {
      setRecomputing(false);
    }
  };

  const handleSimulate = async () => {
    if (!checkin || !checkout) return;
    setSimLoading(true);
    setSimResult(null);
    try {
      const res = await ota.getPropertyPricing(propId, checkin, checkout);
      setSimResult(res.data);
    } catch (e: any) {
      setMessage({ type: 'error', text: e?.response?.data?.message ?? 'Simulation failed.' });
    } finally {
      setSimLoading(false);
    }
  };

  if (loading) {
    return (
      <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
        <AdminLayout title="Rate Calendar" contentClassName="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </AdminLayout>
      </ProtectedPage>
    );
  }

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout
        title="Rate Calendar"
        rightContent={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/ota/properties')}>
              ← Properties
            </Button>
            <Button size="sm" onClick={handleRecompute} disabled={recomputing}>
              {recomputing
                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Computing...</>
                : <><RefreshCw className="h-4 w-4 mr-2" />Recompute Rates</>
              }
            </Button>
          </div>
        }
        contentClassName="flex flex-col gap-6 p-0 md:p-0"
      >

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rate Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {property?.name ?? `Property #${propId}`} — Next 30 days
          </p>
        </div>

        {message && (
          <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
            {message.type === 'success'
              ? <CheckCircle2 className="h-4 w-4" />
              : <AlertCircle className="h-4 w-4" />
            }
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Rate Table */}
          <div className="lg:col-span-2">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Day</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Base Rate</TableHead>
                    <TableHead>Final Rate</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rates.map(r => {
                    const d   = new Date(r.date);
                    const dow = d.getDay();
                    const hasDiscount = r.final_rate < r.base_rate;
                    return (
                      <TableRow key={r.date}>
                        <TableCell>
                          <Badge variant={dayBadgeVariant(dow)} className="text-xs font-normal">
                            {DAY_NAMES[dow]}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{r.date}</TableCell>
                        <TableCell className={hasDiscount ? 'text-muted-foreground line-through text-sm' : 'text-sm'}>
                          {formatRupiah(r.base_rate)}
                        </TableCell>
                        <TableCell className="font-medium text-sm">
                          {formatRupiah(r.final_rate)}
                          {hasDiscount && (
                            <span className="ml-1 text-xs text-green-600">
                              ({Math.round((1 - r.final_rate / r.base_rate) * 100)}% off)
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {r.is_dirty
                            ? <Badge variant="secondary" className="text-xs">pending push</Badge>
                            : <Badge variant="outline" className="text-xs text-muted-foreground">synced</Badge>
                          }
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {rates.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                        No rate data found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Simulator */}
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4" />
                  Price Simulator
                </CardTitle>
                <CardDescription>Calculate total cost for a stay</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="checkin">Check-in</Label>
                  <Input
                    id="checkin"
                    type="date"
                    min={today}
                    value={checkin}
                    onChange={e => setCheckin(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="checkout">Check-out</Label>
                  <Input
                    id="checkout"
                    type="date"
                    min={checkin || today}
                    value={checkout}
                    onChange={e => setCheckout(e.target.value)}
                  />
                </div>
                <Button
                  onClick={handleSimulate}
                  disabled={!checkin || !checkout || simLoading}
                  className="w-full"
                >
                  {simLoading
                    ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Calculating...</>
                    : 'Calculate Price'
                  }
                </Button>

                {simResult && (
                  <>
                    <Separator />
                    <div className="flex flex-col gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Nights</span>
                        <span className="font-medium">{simResult.nights}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Avg / night</span>
                        <span className="font-medium">{formatRupiah(simResult.avg_per_night)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>{formatRupiah(simResult.total)}</span>
                      </div>
                    </div>

                    {simResult.daily?.length > 0 && (
                      <>
                        <Separator />
                        <p className="text-xs text-muted-foreground font-medium">Daily breakdown</p>
                        <div className="flex flex-col gap-1">
                          {simResult.daily.map((d: DailyRate) => (
                            <div key={d.date} className="flex justify-between text-xs">
                              <span className="text-muted-foreground">
                                {d.date} <span className="text-foreground/50">({DAY_NAMES[d.day_of_week]})</span>
                              </span>
                              <span className={d.base_rate !== d.final_rate ? 'text-green-600 font-medium' : ''}>
                                {formatRupiah(d.final_rate)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Legend */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" />
                  Pricing Logic
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">Weekday</Badge>
                  <span>Mon – Thu: base weekday rate</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">Friday</Badge>
                  <span>Fri: base friday rate</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="text-xs">Weekend</Badge>
                  <span>Sat – Sun: base weekend rate</span>
                </div>
                <Separator className="my-1" />
                <span>Pricing Rules &amp; Promotions may override the base rate.</span>
              </CardContent>
            </Card>
          </div>

        </div>

      </AdminLayout>
    </ProtectedPage>
  );
}
