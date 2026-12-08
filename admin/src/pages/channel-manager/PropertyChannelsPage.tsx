import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  RefreshCw,
  Link2,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Radio,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { OtaApiClient, Channel, ChannelConnection } from '@/api/OtaApiClient';

const ota = new OtaApiClient();

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  healthy:      'default',
  warning:      'secondary',
  failed:       'destructive',
  disconnected: 'outline',
};

const StatusIcon = ({ status }: { status: string }) => {
  if (status === 'healthy')      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  if (status === 'warning')      return <AlertCircle  className="h-4 w-4 text-yellow-500" />;
  if (status === 'failed')       return <XCircle      className="h-4 w-4 text-red-500" />;
  return <WifiOff className="h-4 w-4 text-muted-foreground" />;
};

export default function PropertyChannelsPage() {
  const { id }    = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const propId    = parseInt(id!);

  const [channels, setChannels]       = useState<Channel[]>([]);
  const [connections, setConnections] = useState<ChannelConnection[]>([]);
  const [loading, setLoading]         = useState(true);
  const [syncing, setSyncing]         = useState<string | null>(null);
  const [editing, setEditing]         = useState<string | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [editForm, setEditForm]       = useState({
    ical_url: '', external_url: '', markup_pct: 0, sync_enabled: false,
  });
  const [message, setMessage]   = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ch, cc] = await Promise.all([
        ota.getChannels(),
        ota.getPropertyChannels(propId),
      ]);
      setChannels(ch.data);
      setConnections(cc.data);
    } finally {
      setLoading(false);
    }
  }, [propId]);

  useEffect(() => { load(); }, [load]);

  const getConnection = (channelId: string) =>
    connections.find(c => c.channel_id === channelId);

  const openEdit = (channelId: string) => {
    const conn = getConnection(channelId);
    setEditForm({
      ical_url:     conn?.ical_url     ?? '',
      external_url: conn?.external_url ?? '',
      markup_pct:   parseFloat(conn?.markup_pct ?? '0'),
      sync_enabled: conn?.sync_enabled ?? false,
    });
    setEditing(channelId);
    setMessage(null);
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaveLoading(true);
    try {
      await ota.upsertChannelConnection(propId, editing, editForm);
      setMessage({ type: 'success', text: 'Channel connection saved.' });
      setEditing(null);
      await load();
    } catch {
      setMessage({ type: 'error', text: 'Failed to save connection.' });
    } finally {
      setSaveLoading(false);
    }
  };

  const handleSync = async (channelId: string) => {
    setSyncing(channelId);
    setMessage(null);
    try {
      const res = await ota.syncIcal(propId, channelId);
      setMessage({
        type: 'success',
        text: `iCal sync done — ${res.imported ?? 0} imported, ${res.skipped ?? 0} skipped.`,
      });
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: e?.response?.data?.message ?? 'Sync failed.' });
    } finally {
      setSyncing(null);
    }
  };

  if (loading) {
    return (
      <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
        <AdminLayout title="Channel Manager" contentClassName="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </AdminLayout>
      </ProtectedPage>
    );
  }

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout
        title="Channel Manager"
        rightContent={
          <Button variant="outline" size="sm" onClick={() => navigate('/ota/properties')}>
            ← Back to Properties
          </Button>
        }
        contentClassName="flex flex-col gap-6 p-0 md:p-0"
      >

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Channel Manager</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Property #{propId} — Manage OTA channel connections and iCal sync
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

        <div className="flex flex-col gap-4">
          {channels.map(channel => {
            const conn      = getConnection(channel.id);
            const isEditing = editing === channel.id;
            const isSyncing = syncing === channel.id;

            return (
              <Card key={channel.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                          {channel.name}
                          {conn && (
                            <Badge variant={statusVariant[conn.sync_status] ?? 'outline'} className="text-xs">
                              <StatusIcon status={conn.sync_status} />
                              <span className="ml-1">{conn.sync_status}</span>
                            </Badge>
                          )}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-1">
                          <span className="capitalize">{channel.type}</span>
                          {channel.supports_ical && (
                            <Badge variant="outline" className="text-xs">iCal</Badge>
                          )}
                          {channel.supports_api && (
                            <Badge variant="outline" className="text-xs">API</Badge>
                          )}
                          {parseFloat(channel.commission_pct) > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {channel.commission_pct}% commission
                            </Badge>
                          )}
                        </CardDescription>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {channel.supports_ical && conn?.ical_url && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSync(channel.id)}
                          disabled={isSyncing}
                        >
                          {isSyncing
                            ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            : <RefreshCw className="h-4 w-4 mr-1" />
                          }
                          {isSyncing ? 'Syncing...' : 'Sync iCal'}
                        </Button>
                      )}
                      <Button
                        variant={isEditing ? 'ghost' : 'outline'}
                        size="sm"
                        onClick={() => isEditing ? setEditing(null) : openEdit(channel.id)}
                      >
                        {isEditing ? 'Cancel' : conn ? 'Edit' : '+ Connect'}
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {/* Current connection info */}
                {!isEditing && conn && (
                  <>
                    <Separator />
                    <CardContent className="pt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      {conn.ical_url && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">iCal URL</p>
                          <p className="truncate font-mono text-xs">{conn.ical_url}</p>
                        </div>
                      )}
                      {conn.external_url && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Listing URL</p>
                          <p className="truncate text-xs">{conn.external_url}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Markup</p>
                        <p className="text-xs font-medium">{conn.markup_pct}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Auto-sync</p>
                        <div className="flex items-center gap-1">
                          {conn.sync_enabled
                            ? <><Wifi className="h-3 w-3 text-green-500" /><span className="text-xs">Enabled</span></>
                            : <><WifiOff className="h-3 w-3 text-muted-foreground" /><span className="text-xs text-muted-foreground">Disabled</span></>
                          }
                        </div>
                      </div>
                      {conn.last_synced_at && (
                        <div className="col-span-2">
                          <p className="text-xs text-muted-foreground mb-1">Last synced</p>
                          <p className="text-xs">{new Date(conn.last_synced_at).toLocaleString('id-ID')}</p>
                        </div>
                      )}
                    </CardContent>
                  </>
                )}

                {/* Edit form */}
                {isEditing && (
                  <>
                    <Separator />
                    <CardContent className="pt-4 flex flex-col gap-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`ical-${channel.id}`}>iCal URL</Label>
                          <Input
                            id={`ical-${channel.id}`}
                            type="url"
                            placeholder="https://calendar.google.com/..."
                            value={editForm.ical_url}
                            onChange={e => setEditForm(f => ({ ...f, ical_url: e.target.value }))}
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`ext-${channel.id}`}>Listing URL</Label>
                          <Input
                            id={`ext-${channel.id}`}
                            type="url"
                            placeholder="https://airbnb.com/rooms/..."
                            value={editForm.external_url}
                            onChange={e => setEditForm(f => ({ ...f, external_url: e.target.value }))}
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`markup-${channel.id}`}>Markup %</Label>
                          <Input
                            id={`markup-${channel.id}`}
                            type="number"
                            min={0} max={100} step={0.5}
                            value={editForm.markup_pct}
                            onChange={e => setEditForm(f => ({ ...f, markup_pct: parseFloat(e.target.value) }))}
                          />
                        </div>
                        <div className="flex items-center gap-3 pt-5">
                          <Switch
                            id={`sync-${channel.id}`}
                            checked={editForm.sync_enabled}
                            onCheckedChange={v => setEditForm(f => ({ ...f, sync_enabled: v }))}
                          />
                          <Label htmlFor={`sync-${channel.id}`}>Enable auto-sync</Label>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                        <Button onClick={handleSave} disabled={saveLoading}>
                          {saveLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                          Save
                        </Button>
                      </div>
                    </CardContent>
                  </>
                )}
              </Card>
            );
          })}
        </div>

      </AdminLayout>
    </ProtectedPage>
  );
}
