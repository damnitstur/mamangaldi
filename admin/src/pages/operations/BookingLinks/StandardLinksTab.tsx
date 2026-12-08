import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Plus, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { BookingLink } from '@/types/booking-link';
import content from '@/data/generateBookingLinksContent.json';
import { Villa, GenerateResult } from './useBookingLinksPage';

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
  loadingVillas: boolean;
  villasError: Error | null;
  selectedVillas: number[];
  setSelectedVillas: (ids: number[]) => void;
  whatsappNumber: string;
  setWhatsappNumber: (v: string) => void;
  isActive: boolean;
  setIsActive: (v: boolean) => void;
  paymentGateway: 'midtrans' | 'xendit' | 'default';
  setPaymentGateway: (v: 'midtrans' | 'xendit' | 'default') => void;
  generating: boolean;
  generateError: string | null;
  result: GenerateResult | null;
  allSelected: boolean;
  handleVillaToggle: (postId: number) => void;
  handleSelectAll: (checked: boolean) => void;
  handleGenerate: () => void;
}

export function StandardLinksTab({
  villas,
  loadingVillas,
  villasError,
  selectedVillas,
  setSelectedVillas,
  whatsappNumber,
  setWhatsappNumber,
  isActive,
  setIsActive,
  paymentGateway,
  setPaymentGateway,
  generating,
  generateError,
  result,
  allSelected,
  handleVillaToggle,
  handleSelectAll,
  handleGenerate,
}: Props) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      {/* Alerts */}
      {(generateError || villasError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {generateError || (villasError as any)?.message || 'Gagal memuat data'}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Config card ── */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              {content.standardTab.formCard.title}
            </CardTitle>
            <CardDescription>{content.standardTab.formCard.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* WhatsApp */}
            <div className="space-y-2">
              <Label htmlFor="whatsapp">{content.standardTab.whatsapp.label}</Label>
              <Input
                id="whatsapp"
                placeholder={content.standardTab.whatsapp.placeholder}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                type="tel"
              />
              <p className="text-xs text-muted-foreground">{content.standardTab.whatsapp.help}</p>
            </div>

            {/* Is Active */}
            <div className="space-y-2">
              <Label>{content.standardTab.isActive.label}</Label>
              <div className="flex items-center gap-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <p className="text-xs text-muted-foreground">
                  {isActive
                    ? content.standardTab.isActive.activeText
                    : content.standardTab.isActive.inactiveText}
                </p>
              </div>
            </div>

            {/* Payment gateway */}
            <div className="space-y-2">
              <Label htmlFor="payment-gateway">Metode Pembayaran</Label>
              <Select
                value={paymentGateway}
                onValueChange={(v) => setPaymentGateway(v as typeof paymentGateway)}
              >
                <SelectTrigger id="payment-gateway" className="w-full">
                  <SelectValue placeholder="Pilih gateway..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default (ikuti konfigurasi global)</SelectItem>
                  <SelectItem value="xendit">Xendit (Invoice / VA)</SelectItem>
                  <SelectItem value="midtrans">Midtrans (Snap)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Metode pembayaran yang akan digunakan customer saat membuka link ini.
              </p>
            </div>

            {/* Generate button */}
            <Button
              onClick={handleGenerate}
              disabled={generating || loadingVillas || selectedVillas.length === 0}
              className="w-full"
            >
              {generating
                ? 'Generating...'
                : `${content.standardTab.generateButton} (${selectedVillas.length})`}
            </Button>
          </CardContent>
        </Card>

        {/* ── Villa selection ── */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{content.standardTab.villaSelection.title}</CardTitle>
            <CardDescription>{content.standardTab.villaSelection.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Select all */}
            <div className="flex items-center gap-2 p-2 border rounded-lg bg-secondary">
              <Checkbox
                id="select-all"
                checked={allSelected}
                onCheckedChange={handleSelectAll}
              />
              <Label htmlFor="select-all" className="font-medium cursor-pointer">
                {content.standardTab.selectAll} ({selectedVillas.length}/{villas.length})
              </Label>
            </div>

            {/* Villa list */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {loadingVillas ? (
                <div className="text-center text-muted-foreground py-4">
                  {content.standardTab.loading}
                </div>
              ) : villas.length === 0 ? (
                <div className="text-center text-muted-foreground py-4">
                  {content.standardTab.noVillas}
                </div>
              ) : (
                villas.map((villa) => (
                  <div
                    key={villa.id}
                    className="flex items-center gap-2 p-2 border rounded-lg hover:bg-secondary cursor-pointer transition-colors"
                    onClick={() => handleVillaToggle(villa.id)}
                  >
                    <Checkbox
                      id={`villa-${villa.id}`}
                      checked={selectedVillas.includes(villa.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedVillas([...selectedVillas, villa.id]);
                        } else {
                          setSelectedVillas(selectedVillas.filter((id) => id !== villa.id));
                        }
                      }}
                    />
                    <Label
                      htmlFor={`villa-${villa.id}`}
                      className="flex-1 font-medium cursor-pointer"
                    >
                      {villa.nama_villa}
                    </Label>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Results ── */}
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              {content.standardTab.results.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="border rounded-lg p-3">
                <div className="text-sm text-muted-foreground">{content.standardTab.results.created}</div>
                <div className="text-2xl font-bold">{result.created}</div>
              </div>
              <div className="border rounded-lg p-3">
                <div className="text-sm text-muted-foreground">{content.standardTab.results.updated}</div>
                <div className="text-2xl font-bold">{result.updated}</div>
              </div>
              <div className="border rounded-lg p-3">
                <div className="text-sm text-muted-foreground">{content.standardTab.results.failed}</div>
                <div className="text-2xl font-bold">{result.failed}</div>
              </div>
            </div>

            {/* Skipped villas */}
            {result.skipped && result.skipped.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  Dilewati ({result.skipped.length})
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto mt-3">
                  {result.skipped.map((s, i) => (
                    <div
                      key={i}
                      className="bg-card border border-destructive/20 rounded-lg p-3 space-y-1"
                    >
                      <div className="font-medium text-sm text-destructive">
                        {s.villa_name ?? `Property ID ${s.property_id}`}
                      </div>
                      {s.reason === 'no_pricing' && (
                        <p className="text-xs text-muted-foreground">
                          ⚠ Harga belum dikonfigurasi. Atur harga di menu{' '}
                          <button
                            className="underline font-medium text-foreground"
                            onClick={() => navigate('/pricing')}
                          >
                            Pricing
                          </button>{' '}
                          terlebih dahulu.
                        </p>
                      )}
                      {s.reason === 'not_available' && (
                        <div>
                          <p className="text-xs text-destructive">⚠ Tanggal tidak tersedia.</p>
                          {s.conflicting_bookings && s.conflicting_bookings.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {s.conflicting_bookings.map((b, j) => {
                                let layerDesc = 'Bentrok jadwal';
                                let badgeLabel = b.type || b.status;
                                if (b.layer === 'reservation') {
                                  layerDesc = 'Booking Final';
                                  badgeLabel =
                                    b.type === 'approved'
                                      ? 'Confirmed'
                                      : b.type === 'block'
                                      ? 'Blocked'
                                      : 'Pending';
                                } else if (b.layer === 'soft_hold') {
                                  layerDesc = b.expires_at
                                    ? `Hold s.d. ${new Date(b.expires_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                                    : 'Soft Hold';
                                  badgeLabel = 'Soft Hold';
                                } else if (b.layer === 'booking_link') {
                                  layerDesc = 'Pricing Link Overlap';
                                  badgeLabel = 'Link Aktif';
                                }
                                return (
                                  <div key={j} className="bg-card border rounded p-2 text-[10px]">
                                    <div className="flex justify-between items-start mb-1">
                                      <div>
                                        <span className="font-semibold text-primary">
                                          {b.booking_code}
                                        </span>
                                        <span className="ml-1 text-foreground">
                                          ({b.guest_name})
                                        </span>
                                      </div>
                                      <Badge
                                        variant="outline"
                                        className="ml-2 text-[10px] h-4 px-1"
                                      >
                                        {badgeLabel}
                                      </Badge>
                                    </div>
                                    <div className="text-muted-foreground">
                                      {layerDesc} • {formatDisplayDate(b.checkin)} –{' '}
                                      {formatDisplayDate(b.checkout)}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      {s.reason !== 'no_pricing' && s.reason !== 'not_available' && (
                        <p className="text-xs text-muted-foreground">{s.message ?? s.reason}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Generated links */}
            {result.links.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold">{content.standardTab.results.generatedLinks}</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {result.links.map((link) => (
                    <div key={link.id} className="border rounded-lg p-3 space-y-1">
                      <div className="font-medium text-sm">
                        {(link as any).villa?.nama_villa ||
                          content.standardTab.results.unknownVilla}
                      </div>
                      <code className="text-xs bg-secondary px-2 py-1 rounded break-all block">
                        {link.full_booking_url || link.booking_url}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={() => navigate('/admin/booking-links')} className="w-full">
              {content.standardTab.results.done}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
