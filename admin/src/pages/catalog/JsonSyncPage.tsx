import React, { useState } from 'react';
import {
  RefreshCcw,
  Cloud,
  Calendar,
  CheckCircle2,
  XCircle,
  Loader2,
  Info,
  Clock,
  List,
  Tag,
  Image as ImageIcon,
  Trash2,
  AlertTriangle,
  UtensilsCrossed,
} from 'lucide-react';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import axios from 'axios';

const API_BASE = import.meta.env.DEV ? '' : window.location.origin;

type SyncStatus = 'idle' | 'loading' | 'success' | 'error';

interface SyncStep {
  step: string;
  status: 'ok' | 'error' | 'partial';
  detail: string;
}

interface SyncResult {
  status: SyncStatus;
  message: string;
  elapsed?: number;
  timestamp?: string;
  steps?: SyncStep[];
  error_type?: string;
}

function getAuthHeader() {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

type SyncEndpoint = 'all' | 'calendar' | 'index' | 'discounts' | 'gallery' | 'cafe' | 'algolia' | 'purge';

async function callSync(endpoint: SyncEndpoint): Promise<SyncResult> {
  const res = await axios.post(
    `${API_BASE}/api/v1/admin/json-sync/${endpoint}`,
    {},
    { headers: { ...getAuthHeader(), Accept: 'application/json' } }
  );

  return {
    status: res.data.success ? 'success' : 'error',
    message: res.data.message,
    elapsed: res.data.elapsed,
    steps: res.data.steps,
    timestamp: new Date().toLocaleTimeString('id-ID'),
  };
}

interface SyncCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  badge: string;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'warning';
  onSync: () => Promise<void>;
  result: SyncResult;
  note?: string;
  dangerous?: boolean;
}

function SyncCard({
  title,
  description,
  icon,
  badge,
  badgeVariant = 'secondary',
  onSync,
  result,
  note,
  dangerous = false,
}: SyncCardProps) {
  return (
    <Card size='sm' className={dangerous ? 'border-red-200 dark:border-red-900 rounded' : 'rounded'}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-3">
            <div className={`p-2 w-fit rounded ${dangerous ? 'bg-red-50 text-red-500' : 'bg-muted'}`}>
              {icon}
            </div>
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="text-sm sr-only mt-0.5">{description}</CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {note && (
          <div className={`flex gap-2 text-xs text-muted-foreground rounded-md p-2.5 ${dangerous ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'bg-muted/50'}`}>
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>{note}</span>
          </div>
        )}

        {/* Success / Error Alerts */}
        {result.status === 'success' && (
          <Alert className="border-green-200 bg-green-50 dark:bg-green-950/20 py-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700 dark:text-green-400 text-sm">
              {result.message}
              {result.elapsed && <span className="ml-2 text-xs opacity-70">({result.elapsed}s)</span>}
              {result.timestamp && (
                <span className="ml-2 flex items-center gap-1 text-xs opacity-60 mt-1">
                  <Clock className="h-3 w-3" /> {result.timestamp}
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {result.status === 'error' && (
          <Alert variant="destructive" className="py-2">
            <XCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              {result.message}
              {result.error_type && <div className="text-xs mt-1 font-mono opacity-80">{result.error_type}</div>}
            </AlertDescription>
          </Alert>
        )}

        {/* Detailed Steps Progress */}
        {result.steps && result.steps.length > 0 && (
          <div className="bg-muted dark:bg-slate-900 border rounded-md p-3 space-y-2 mt-2">
            <div className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">
              Log Proses
            </div>
            {result.steps.map((step, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  {step.status === 'ok' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                  ) : step.status === 'partial' ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-yellow-500" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-red-500" />
                  )}
                  {step.step}
                </span>
                <span className="text-muted-foreground text-xs">{step.detail}</span>
              </div>
            ))}
          </div>
        )}

        <Button
          onClick={onSync}
          disabled={result.status === 'loading'}
          className="w-full"
          size='sm'
          variant={dangerous ? 'destructive' : result.status === 'success' ? 'outline' : 'default'}
        >
          {result.status === 'loading' ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sedang memproses...</>
          ) : (
            <>{result.status === 'success' ? 'Jalankan Ulang' : (dangerous ? 'Hapus Data' : 'Sync')}</>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function JsonSyncPage() {
  const [allResult, setAllResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [calendarResult, setCalendarResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [indexResult, setIndexResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [discountsResult, setDiscountsResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [galleryResult, setGalleryResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [cafeResult, setCafeResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [algoliaResult, setAlgoliaResult] = useState<SyncResult>({ status: 'idle', message: '' });
  const [purgeResult, setPurgeResult] = useState<SyncResult>({ status: 'idle', message: '' });

  const executeSync = async (endpoint: SyncEndpoint, setter: React.Dispatch<React.SetStateAction<SyncResult>>) => {
    setter({ status: 'loading', message: '' });
    try {
      setter(await callSync(endpoint));
    } catch (err: any) {
      setter({
        status: 'error',
        message: err?.response?.data?.message || err?.message || 'Gagal menghubungi server.',
        error_type: err?.response?.data?.error_type,
      });
    }
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout title="Katalog — Sync Data Publik">
        <SyncCard
          title="Sync Semua Data"
          description="Villa, foto, harga, ketersediaan, cafe, dan promosi"
          icon={<Cloud className="h-5 w-5 text-blue-500" />}
          badge="Full Rebuild"
          badgeVariant="default"
          onSync={() => executeSync('all', setAllResult)}
          result={allResult}
          note="Jalankan jika ada perubahan besar. Proses ini men-generate ulang seluruh JSON villa, kalender, galeri, cafe, dan memicu revalidation cache publik."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <SyncCard
            title="Sync Kalender"
            description="Harga, ketersediaan, booking"
            icon={<Calendar className="h-5 w-5 text-green-500" />}
            badge="Cepat"
            onSync={() => executeSync('calendar', setCalendarResult)}
            result={calendarResult}
            note="Update setelah tambah blokir / terima booking."
          />

          <SyncCard
            title="Sync Daftar Villa"
            description="Nama, lokasi, fasilitas dasar"
            icon={<List className="h-5 w-5 text-purple-500" />}
            badge="Cepat"
            onSync={() => executeSync('index', setIndexResult)}
            result={indexResult}
            note="Update setelah tambah/edit properti villa baru."
          />

          <SyncCard
            title="Sync Promosi"
            description="Diskon aktif dan special rules"
            icon={<Tag className="h-5 w-5 text-orange-500" />}
            badge="Sangat Cepat"
            onSync={() => executeSync('discounts', setDiscountsResult)}
            result={discountsResult}
            note="Update saat mengaktifkan atau mematikan promo."
          />

          <SyncCard
            title="Sync Foto & Galeri"
            description="Generate dan upload ulang gambar"
            icon={<ImageIcon className="h-5 w-5 text-pink-500" />}
            badge="Foto & Media"
            onSync={() => executeSync('gallery', setGalleryResult)}
            result={galleryResult}
            note="Update setelah mengunggah atau hapus foto villa."
          />

          <SyncCard
            title="Sync Menu Cafe"
            description="Katalog menu, kategori & harga cafe"
            icon={<UtensilsCrossed className="h-5 w-5 text-amber-500" />}
            badge="Cafe"
            onSync={() => executeSync('cafe', setCafeResult)}
            result={cafeResult}
            note="Update setelah mengubah menu, kategori, atau harga cafe."
          />

          <SyncCard
            title="Sync Algolia Search"
            description="Kirim data terbaru dari R2 ke indeks pencarian Algolia"
            icon={<Cloud className="h-5 w-5 text-sky-600" />}
            badge="Algolia"
            onSync={() => executeSync('algolia', setAlgoliaResult)}
            result={algoliaResult}
            note="Jalankan setelah melakukan sync data atau jika hasil pencarian website utama tidak sesuai."
          />
        </div>

        <div className="mt-8 pt-4 border-t border-dashed">
          <h3 className="text-lg font-medium text-red-600 mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" /> Developer area!
          </h3>
          <SyncCard
            title="Hapus Semua JSON"
            description="Hapus data statis Next.js — gambar tetap aman."
            icon={<Trash2 className="h-5 w-5" />}
            badge="Aman"
            dangerous={true}
            onSync={() => {
              if (confirm('Ini akan menghapus semua file JSON dari server dan Cloudflare R2. Website Mamang Aldi akan kosong sampai Anda menjalankan "Sync Semua Data". Gambar TIDAK ikut terhapus. Lanjutkan?')) {
                executeSync('purge', setPurgeResult);
              } else {
                return Promise.resolve();
              }
            }}
            result={purgeResult}
            note="Gunakan untuk reset data publik Next.js. Gambar di halaman admin dan publik tetap aman — hanya file JSON yang dihapus."
          />
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
