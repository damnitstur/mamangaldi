import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle2, Calendar, Copy, ArrowLeft } from 'lucide-react';
import { linkBookingsService } from '@/api/LinkBookingsService';
import { AvailabilityResult } from '@/types/booking-link';
import { useNavigate } from 'react-router-dom';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';

interface Villa {
  id: number;
  nama_villa: string;
  slug: string;
}

export default function CheckAvailabilityPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa', 'ViewAny:Booking']}>
      <CheckAvailabilityContent />
    </ProtectedPage>
  );
}

function CheckAvailabilityContent() {
  const navigate = useNavigate();
  const [villas, setVillas] = useState<Villa[]>([]);
  const [villaId, setVillaId] = useState<string>('all');
  const [checkinDate, setCheckinDate] = useState<string>('');
  const [checkoutDate, setCheckoutDate] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AvailabilityResult | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fetch villas on mount
  useEffect(() => {
    const fetchVillas = async () => {
      try {
        setLoading(true);
        const villasList = await reservationApiClient.getProperties();

        let villaData: Villa[] = [];
        if (Array.isArray(villasList)) {
          villaData = villasList;
        } else if (villasList?.data?.items && Array.isArray(villasList.data.items)) {
          villaData = villasList.data.items;
        } else if (villasList?.data && Array.isArray(villasList.data)) {
          villaData = villasList.data;
        } else if (villasList?.items && Array.isArray(villasList.items)) {
          villaData = villasList.items;
        }

        setVillas(villaData);
      } catch (err) {
        console.error('Error fetching villas:', err);
        setVillas([]); // Ensure villas is always an array
      } finally {
        setLoading(false);
      }
    };

    fetchVillas();
  }, []);

  const handleCheckAvailability = async () => {
    // Validate form
    if (!checkinDate || !checkoutDate) {
      setError('Please select both check-in and check-out dates');
      return;
    }

    const checkinTime = new Date(checkinDate).getTime();
    const checkoutTime = new Date(checkoutDate).getTime();

    if (checkinTime >= checkoutTime) {
      setError('Check-out date must be after check-in date');
      return;
    }

    try {
      setChecking(true);
      setError(null);
      setResult(null);

      const response = await linkBookingsService.checkAvailability({
        villa_id: villaId && villaId !== 'all' ? parseInt(villaId) : undefined,
        checkin_date: checkinDate,
        checkout_date: checkoutDate,
      });

      setResult(response);
      setSuccess(null);
    } catch (err) {
      setError((err as Error).message || 'Failed to check availability');
    } finally {
      setChecking(false);
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setSuccess('Booking link copied to clipboard!');
    setTimeout(() => setSuccess(null), 2000);
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  return (
    <AdminLayout 
      title="Check Availability" 
      contentClassName="space-y-6"
      rightContent={
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/admin/booking-links')}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      }
    >

      {/* Alerts */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="border-primary/20 bg-primary/5">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <AlertDescription className="text-primary/80">{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Form Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Search Criteria
            </CardTitle>
            <CardDescription>Select dates and optionally a specific villa</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Villa Select */}
            <div className="space-y-2">
              <Select value={villaId} onValueChange={setVillaId}>
                <SelectTrigger id="villa-select" className='w-full'>
                  <SelectValue placeholder="Leave empty to check all villas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
              <SelectLabel>Villa (Optional)</SelectLabel>
                  <SelectItem value="all">All Villas</SelectItem>
                  {villas.map((villa) => (
                    <SelectItem key={villa.id} value={villa.id.toString()}>
                      {villa.nama_villa}
                    </SelectItem>
                  ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Checkin Date */}
            <div className="space-y-2">
              <Label htmlFor="checkin-date">Check-in Date</Label>
              <Input
                id="checkin-date"
                type="date"
                value={checkinDate}
                onChange={(e) => setCheckinDate(e.target.value)}
                min={getTodayDate()}
              />
            </div>

            {/* Checkout Date */}
            <div className="space-y-2">
              <Label htmlFor="checkout-date">Check-out Date</Label>
              <Input
                id="checkout-date"
                type="date"
                value={checkoutDate}
                onChange={(e) => setCheckoutDate(e.target.value)}
                min={checkinDate || getTodayDate()}
              />
            </div>

            {/* Check Button */}
            <Button
              onClick={handleCheckAvailability}
              disabled={checking || loading}
              className="w-full"
            >
              {checking ? 'Checking...' : 'Check Availability'}
            </Button>
          </CardContent>
        </Card>

        {/* Results Card */}
        <div className="lg:col-span-2">
          {result && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {result.available ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      <span>Available</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-5 w-5 text-destructive" />
                      <span>Not Available</span>
                    </>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.available ? (
                  // Available Result
                  <div className="space-y-4">
                    <Alert className="border-primary/20 bg-primary/5">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      {result.villa_name && <AlertTitle className="text-primary">{result.villa_name}</AlertTitle>}
                      <AlertDescription className="text-primary/80">{result.message}</AlertDescription>
                    </Alert>

                    {result.available_villas && result.available_villas.length > 0 ? (
                      <div className="space-y-4">
                        {result.available_villas.map((villa, idx) => (
                          <div key={idx} className="border rounded-lg p-4 space-y-4">
                            <h4 className="font-semibold">{villa.villa_name}</h4>
                            <div className="grid grid-cols-3 gap-4">
                              <div className="bg-secondary p-3 rounded-lg">
                                <div className="text-xs text-muted-foreground mb-1">Check-in</div>
                                <div className="font-semibold">{villa.checkin}</div>
                              </div>
                              <div className="bg-secondary p-3 rounded-lg">
                                <div className="text-xs text-muted-foreground mb-1">Check-out</div>
                                <div className="font-semibold">{villa.checkout}</div>
                              </div>
                              <div className="bg-secondary p-3 rounded-lg">
                                <div className="text-xs text-muted-foreground mb-1">Nights</div>
                                <div className="font-semibold">{villa.total_nights}</div>
                              </div>
                            </div>
                            {villa.booking_url && (
                              <div className="bg-secondary p-3 rounded-lg space-y-2">
                                <div className="text-sm font-medium">Booking Link</div>
                                <div className="flex items-center gap-2">
                                  <code className="flex-1 text-xs bg-background px-3 py-2 rounded break-all">
                                    {villa.booking_url}
                                  </code>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleCopyUrl(villa.booking_url!)}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Copy className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="bg-secondary p-3 rounded-lg">
                            <div className="text-xs text-muted-foreground mb-1">Check-in</div>
                            <div className="font-semibold">{result.checkin}</div>
                          </div>
                          <div className="bg-secondary p-3 rounded-lg">
                            <div className="text-xs text-muted-foreground mb-1">Check-out</div>
                            <div className="font-semibold">{result.checkout}</div>
                          </div>
                          <div className="bg-secondary p-3 rounded-lg">
                            <div className="text-xs text-muted-foreground mb-1">Nights</div>
                            <div className="font-semibold">{result.total_nights}</div>
                          </div>
                        </div>

                        {result.booking_url && (
                          <div className="border rounded-lg p-3 space-y-2">
                            <div className="text-sm font-medium">Booking Link</div>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 text-xs bg-secondary px-3 py-2 rounded break-all">
                                {result.booking_url}
                              </code>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCopyUrl(result.booking_url!)}
                                className="h-8 w-8 p-0"
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  // Unavailable Result
                  <div className="space-y-4">
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      {result.villa_name && <AlertTitle>{result.villa_name}</AlertTitle>}
                      <AlertDescription>{result.message}</AlertDescription>
                    </Alert>

                    {(() => {
                      const renderConflictCard = (booking: any, idx: number) => {
                        let badgeVariant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline';
                        let badgeLabel = booking.type || booking.status || 'Pending';
                        let layerDesc = 'Bentrok jadwal';

                        if (booking.layer === 'reservation') {
                            badgeVariant = booking.type === 'approved' ? 'default' : (booking.type === 'block' ? 'secondary' : 'outline');
                            badgeLabel = booking.type === 'approved' ? 'Confirmed' : (booking.type === 'block' ? 'Blocked' : 'Pending');
                            layerDesc = 'Booking Final';
                        } else if (booking.layer === 'soft_hold') {
                            badgeVariant = 'secondary';
                            badgeLabel = 'Soft Hold';
                            layerDesc = booking.expires_at ? `Hold s.d. ${new Date(booking.expires_at).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'})}` : 'Soft Hold';
                        } else if (booking.layer === 'booking_link') {
                            badgeVariant = 'destructive';
                            badgeLabel = 'Link Aktif';
                            layerDesc = 'Pricing Link Overlap';
                        } else {
                            // Fallback
                            const t = booking.type || booking.status;
                            badgeVariant = t === 'pending' || t === 'submitted' ? 'outline' : 'default';
                        }

                        return (
                          <div key={idx} className="border rounded-lg p-3 bg-card shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <div className="font-medium text-primary">{booking.booking_code}</div>
                                    <div className="text-sm text-foreground">{booking.guest_name}</div>
                                    <div className="text-[10px] text-muted-foreground">{layerDesc}</div>
                                </div>
                                <Badge variant={badgeVariant}>
                                    {badgeLabel}
                                </Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2 mt-2">
                              <div>
                                <div className="text-muted-foreground">Check-in</div>
                                <div>{booking.checkin}</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Check-out</div>
                                <div>{booking.checkout}</div>
                              </div>
                            </div>
                          </div>
                        );
                      };

                      if (result.unavailable_villas && result.unavailable_villas.length > 0) {
                        return (
                          <div className="space-y-4">
                            {result.unavailable_villas.map((villa, idx) => (
                              <div key={idx} className="space-y-2">
                                <div className="text-sm font-medium">{villa.villa_name} - Conflicting Bookings</div>
                                <div className="space-y-2">
                                  {villa.conflicting_bookings.map((booking, bIdx) => renderConflictCard(booking, bIdx))}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      }

                      if (result.conflicting_bookings && result.conflicting_bookings.length > 0) {
                        return (
                          <div className="space-y-2">
                            <div className="text-sm font-medium">
                              Conflicting Bookings ({result.conflicting_bookings.length})
                            </div>
                            <div className="space-y-2">
                              {result.conflicting_bookings.map((booking, idx) => renderConflictCard(booking, idx))}
                            </div>
                          </div>
                        );
                      }

                      return null;
                    })()}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {!result && !checking && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select your search criteria and click "Check Availability"</p>
                  <p className="text-sm mt-2">
                    Leave the villa field empty to check availability across all villas
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
