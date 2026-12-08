import { toast } from 'sonner';
import { ArrowLeft, RefreshCw, MoreVertical, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import FixedPricingCalculator from '@/components/admin/FixedPricingCalculator';
import { BookingLink } from '@/types/booking-link';
import { Villa } from './useBookingLinksPage';

const formatDisplayDate = (dateStr: string | undefined | null) => {
  if (!dateStr) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
};

interface Props {
  villas: Villa[];
  selectedVillaForView: number | null;
  selectedVillaData: Villa | null;
  selectedVillaLink: BookingLink | null;
  selectedVillaForPricing: number | null;
  selectedPricingForEdit: any;
  pricingRecords: any[];
  pricingError: string | null;
  pricingSuccess: string | null;
  actionError: string | null;
  setSelectedVillaForPricing: (id: number | null) => void;
  setSelectedPricingForEdit: (pricing: any) => void;
  handleVillaViewChange: (postId: string) => void;
  handleRegenerateToken: () => void;
  handleEditPricing: (pricingId: number) => void;
  handleDeletePricing: (pricingId: number) => void;
  handlePricingReady: (pricingData: any) => void;
}

export function FixedPriceTab({
  villas,
  selectedVillaForView,
  selectedVillaData,
  selectedVillaLink,
  selectedVillaForPricing,
  selectedPricingForEdit,
  pricingRecords,
  pricingError,
  pricingSuccess,
  actionError,
  setSelectedVillaForPricing,
  setSelectedPricingForEdit,
  handleVillaViewChange,
  handleRegenerateToken,
  handleEditPricing,
  handleDeletePricing,
  handlePricingReady,
}: Props) {
  return (
    <div className="space-y-4">
      {/* Alerts */}
      {(pricingError || actionError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{pricingError || actionError}</AlertDescription>
        </Alert>
      )}
      {pricingSuccess && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{pricingSuccess}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Villa sidebar ── */}
        <Card className="lg:col-span-1">
          <CardContent className="space-y-4">
            {/* Villa selector */}
            <Select
              value={selectedVillaForView?.toString() || ''}
              onValueChange={handleVillaViewChange}
            >
              <SelectTrigger id="villa-select" className="w-full">
                <SelectValue placeholder="Pilih villa..." />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Pilih villa</SelectLabel>
                  {villas.map((villa) => (
                    <SelectItem key={villa.id} value={villa.id.toString()}>
                      {villa.nama_villa}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            {selectedVillaData ? (
              <>
                {selectedVillaLink ? (
                  <>
                    {/* Booking link info */}
                    <div className="border-t pt-3">
                      <p className="text-sm text-muted-foreground mb-2">Booking Link</p>
                      <div className="p-2 rounded border">
                        <p className="text-xs text-muted-foreground/80 break-all">
                          {selectedVillaLink.full_booking_url}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full mt-2"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedVillaLink.full_booking_url || '');
                          toast.success('Link berhasil disalin!');
                        }}
                      >
                        Copy Link
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full mt-1 gap-2 text-amber-700 border-amber-300 hover:bg-amber-50 dark:text-amber-400 dark:border-amber-700 dark:hover:bg-amber-950/30"
                        onClick={handleRegenerateToken}
                      >
                        <RefreshCw className="h-3 w-3" />
                        Recreate Token
                      </Button>
                    </div>

                    {/* Pricing records */}
                    <div className="border-t pt-3">
                      <p className="text-sm text-muted-foreground mb-2">
                        Pricing Records ({pricingRecords.length})
                      </p>
                      {pricingRecords.length > 0 ? (
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                          {pricingRecords.map((pricing) => (
                            <div key={pricing.id} className="p-3 border rounded space-y-2">
                              <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium text-primary">
                                    {formatDisplayDate(pricing.checkin_date)} to{' '}
                                    {formatDisplayDate(pricing.checkout_date)}
                                  </p>
                                  <p className="text-xs text-muted-foreground/80">
                                    Rp {pricing.fixed_total_price?.toLocaleString('id-ID')}
                                  </p>
                                  {/* Payment gateway badge */}
                                  {pricing.payment_gateway ? (
                                    <Badge
                                      variant="secondary"
                                      className="text-xs capitalize mt-1"
                                    >
                                      {pricing.payment_gateway}
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant="destructive"
                                      className="text-xs mt-1"
                                    >
                                      Gateway belum diset
                                    </Badge>
                                  )}
                                </div>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 ml-2 flex-shrink-0"
                                    >
                                      <MoreVertical className="h-3 w-3" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={() => handleEditPricing(pricing.id)}
                                    >
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => handleDeletePricing(pricing.id)}
                                      className="text-destructive"
                                    >
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>

                              {pricing.bookingLink ? (
                                <div className="p-2 rounded border">
                                  <p className="text-xs text-muted-foreground mb-1">Link</p>
                                  <div className="flex items-center gap-1">
                                    <code className="text-xs text-muted-foreground/80 flex-1 truncate px-2 py-1 rounded">
                                      {pricing.bookingLink.full_booking_url}
                                    </code>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 flex-shrink-0"
                                      onClick={() => {
                                        navigator.clipboard.writeText(
                                          pricing.bookingLink?.full_booking_url || ''
                                        );
                                        toast.success('Link berhasil disalin!');
                                      }}
                                    >
                                      Copy
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground italic">
                                  No link assigned
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">
                          Tidak ada pricing records
                        </p>
                      )}
                    </div>

                    {/* Create pricing button */}
                    <Button
                      size="sm"
                      className="w-full mt-4"
                      onClick={() => setSelectedVillaForPricing(selectedVillaData.id)}
                    >
                      + Create Fixed Price
                    </Button>
                  </>
                ) : (
                  <div className="border rounded p-3">
                    <p className="text-xs text-muted-foreground">
                      Belum ada booking link untuk villa ini
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Buat link di tab "Main Link" terlebih dahulu
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center text-muted-foreground py-6">
                Pilih villa dari dropdown di header
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Pricing calculator ── */}
        <div className="lg:col-span-2">
          {(selectedVillaForPricing || selectedPricingForEdit) && selectedVillaData ? (
            <>
              <Button
                size="icon"
                variant="outline"
                className="mb-4"
                onClick={() => {
                  setSelectedVillaForPricing(null);
                  setSelectedPricingForEdit(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <FixedPricingCalculator
                bookingLinkId={selectedVillaLink?.id}
                propertyId={selectedVillaData?.id}
                onPricingReady={handlePricingReady}
                initialData={selectedPricingForEdit}
              />
            </>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-96">
                <p className="text-muted-foreground">
                  {selectedVillaData
                    ? 'Klik "Create Fixed Price" untuk membuat pricing baru'
                    : 'Pilih villa untuk melihat detail dan membuat pricing'}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
