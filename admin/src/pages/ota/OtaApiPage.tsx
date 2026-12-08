import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Code2,
  Copy,
  Check,
  Building2,
  Send,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { villaApiClient, Villa } from '@/api/VillaApiClient';
import { otaSyncApiClient, VillaOtaData } from '@/api/OtaSyncApiClient';
import { toast } from 'sonner';

export default function OtaApiPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();

  const [villas, setVillas] = useState<Villa[]>([]);
  const [selectedVillaId, setSelectedVillaId] = useState<number | null>(null);
  const [loadingVillas, setLoadingVillas] = useState(true);
  const [otaData, setOtaData] = useState<VillaOtaData | null>(null);

  // Direct API states
  const [apiPlatform, setApiPlatform] = useState('Channex Channel Manager API');
  const [apiKey, setApiKey] = useState('dev_sandbox_key_' + Math.random().toString(36).substring(7));
  const [apiClientId, setApiClientId] = useState('MAMANGALDI-OTA-CLIENT-01');
  const [apiSecret, setApiSecret] = useState('sk_sandbox_secret_987654321');
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [apiTestResponse, setApiTestResponse] = useState<any | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Load villas
  useEffect(() => {
    const fetchVillas = async () => {
      try {
        setLoadingVillas(true);
        const res = await villaApiClient.getVillas(1, 100);
        const list: Villa[] = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
        setVillas(list);

        const paramId = searchParams.get('villa');
        if (paramId && list.some((v) => String(v.id) === paramId)) {
          setSelectedVillaId(Number(paramId));
        } else if (list.length > 0) {
          setSelectedVillaId(list[0].id);
        }
      } catch (err: any) {
        toast.error('Gagal memuat daftar villa: ' + err.message);
      } finally {
        setLoadingVillas(false);
      }
    };

    if (!authLoading && user) {
      fetchVillas();
    }
  }, [authLoading, user]);

  const loadVillaOta = async (id: number) => {
    try {
      const res = await otaSyncApiClient.getVillaOta(id);
      setOtaData(res.data);
    } catch (err: any) {
      console.warn('Gagal memuat info villa:', err.message);
    }
  };

  useEffect(() => {
    if (selectedVillaId) {
      loadVillaOta(selectedVillaId);
      setSearchParams({ villa: String(selectedVillaId) });
    }
  }, [selectedVillaId]);

  const webhookUrl = `${window.location.origin}/api/v1/ota/webhook/${otaData?.slug || 'villa'}`;

  const handleTestApi = async () => {
    if (!selectedVillaId) return;
    try {
      setTestingApi(true);
      setApiTestResponse(null);
      const res = await otaSyncApiClient.testApiSandbox(selectedVillaId, {
        platform: apiPlatform,
        apiKey,
        clientId: apiClientId,
        secret: apiSecret,
      });
      setApiTestResponse(res);
      toast.success('Koneksi Sandbox API Berhasil!');
    } catch (err: any) {
      toast.error('Uji coba API gagal: ' + err.message);
    } finally {
      setTestingApi(false);
    }
  };

  return (
    <AdminLayout
      title="OTA via Direct API"
      rightContent={
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs gap-1 border-blue-500/30 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Direct API
          </Badge>
        </div>
      }
    >
      <div className="space-y-6 max-w-7xl mx-auto w-full">
        {/* ── PILIH VILLA SELECTOR TABS ─────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card p-3 rounded-lg border border-border">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary shrink-0" />
            <span className="text-xs font-semibold text-foreground">Pilih Villa:</span>
          </div>

          <div className="flex lg:flex-wrap gap-1.5 overflow-x-auto no-scrollbar">
            {villas.map((v) => (
              <Button
                key={v.id}
                variant={selectedVillaId === v.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedVillaId(v.id)}
                className={`text-xs h-8 px-3 ${selectedVillaId === v.id
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                {v.nama_villa}
              </Button>
            ))}
          </div>
        </div>

        {selectedVillaId && otaData && (
          <div className="space-y-6">
            {/* ── DIRECT API INTEGRATION CARD ───────────────────────────────── */}
            <Card className="border-border shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Code2 className="h-5 w-5 text-indigo-500" />
                      Direct API & Webhook ({otaData.property_name})
                    </CardTitle>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Pilihan Channel Manager / Provider API</Label>
                    <select
                      value={apiPlatform}
                      onChange={(e) => setApiPlatform(e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                    >
                      <option value="Channex Channel Manager API">Channex (Multi-OTA Channel Manager)</option>
                      <option value="Booking.com Connectivity Partner API">Booking.com Connectivity Partner API</option>
                      <option value="Airbnb Direct Partner API">Airbnb Direct Partner API</option>
                      <option value="Agoda YCS API">Agoda YCS API</option>
                      <option value="Custom Direct Webhook">Custom In-house Webhook Engine</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Inbound Webhook URL (Penerima Notifikasi dari OTA)</Label>
                    <div className="flex gap-2">
                      <Input
                        readOnly
                        value={webhookUrl}
                        className="font-mono text-xs bg-muted/50 border-input"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText(webhookUrl);
                          setCopiedWebhook(true);
                          toast.success('Webhook URL disalin');
                          setTimeout(() => setCopiedWebhook(false), 2000);
                        }}
                        className="gap-1.5 shrink-0"
                      >
                        {copiedWebhook ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                        {copiedWebhook ? 'Tersalin' : 'Salin'}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">Client / Property ID</Label>
                    <Input
                      value={apiClientId}
                      onChange={(e) => setApiClientId(e.target.value)}
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">API Key</Label>
                    <Input
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">API Secret Token</Label>
                    <Input
                      type="password"
                      value={apiSecret}
                      onChange={(e) => setApiSecret(e.target.value)}
                      className="text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-4 space-y-3">
                  <div className="flex flex-wrap gap-2 items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-indigo-500" />
                      Uji Konektivitas API (Sandbox Connectivity Tester)
                    </span>
                    <Button
                      size="lg"
                      onClick={handleTestApi}
                      disabled={testingApi}
                      className="gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs w-full lg:w-fit"
                    >
                      <Send className={`h-3.5 w-3.5 ${testingApi ? 'animate-spin' : ''}`} />
                      {testingApi ? 'Menguji API...' : 'Test Handshake API'}
                    </Button>
                  </div>
                  {apiTestResponse && (
                    <div className="rounded-md bg-zinc-950 p-3 text-xs text-zinc-100 font-mono overflow-x-auto space-y-1 border border-zinc-800">
                      <p className="text-emerald-400 font-bold">HTTP 200 OK — Handshake Berhasil</p>
                      <pre className="text-[11px] text-zinc-300">
                        {JSON.stringify(apiTestResponse, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
