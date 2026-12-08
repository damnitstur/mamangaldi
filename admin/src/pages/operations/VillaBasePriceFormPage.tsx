import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PriceInput } from '@/components/PriceInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft, Plus, X, Calendar as CalendarIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import VillaBasePriceApiClient, {
  VillaBasePrice,
  SpecialPriceDate,
} from '@/api/VillaBasePriceApiClient';
import { villaApiClient, Villa } from '@/api/VillaApiClient';
import userApiClient, { User } from '@/api/UserApiClient';
import { formatRupiah } from '@/utils/formatters';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface FormData {
  property_id: number | null;
  admin_id: number | null;
  weekday_price: number;
  friday_price: number;
  weekend_price: number;
  special_price_dates: SpecialPriceDate[];
}

const EMPTY_FORM: FormData = {
  property_id: null,
  admin_id: null,
  weekday_price: 0,
  friday_price: 0,
  weekend_price: 0,
  special_price_dates: [],
};

export default function VillaBasePriceFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, isLoading: authLoading } = useAuth();

  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [villas, setVillas] = useState<Villa[]>([]);
  const [admins, setAdmins] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isEdit, setIsEdit] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      // Check if super admin or developer
      const superAdmin =
        user.roles?.includes('super_admin') || user.roles?.includes('developer') || false;
      setIsSuperAdmin(superAdmin);

      // If not super admin, auto-set admin_id to current user
      if (!superAdmin && !id) {
        setFormData((prev) => ({ ...prev, admin_id: user.id }));
      }

      loadInitialData();
    }
  }, [user, id]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      // Load villas
      const villasResponse = await villaApiClient.getVillas(1, 100);
      setVillas(villasResponse.data.items);

      // Load admins (only for super admin)
      if (user?.roles?.includes('super_admin')) {
        const usersResponse = await userApiClient.getUsers(1, 100, {
          'filter[role]': 'admin,super_admin',
        });
        setAdmins(usersResponse.users || []);
      }

      // Load existing data if editing
      if (id) {
        setIsEdit(true);
        const price = await VillaBasePriceApiClient.getPrice(parseInt(id));
        setFormData({
          property_id: price.property_id,
          admin_id: price.admin_id || null,
          weekday_price: price.weekday_price || 0,
          friday_price: price.friday_price || 0,
          weekend_price: price.weekend_price || 0,
          special_price_dates: price.special_price_dates || [],
        });
      }
    } catch (err) {
      console.error('Error loading data:', err);
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.property_id) {
      setError('Please select a villa');
      return;
    }

    if (!formData.weekday_price) {
      setError('Weekday price is required');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const payload = {
        property_id: formData.property_id,
        admin_id: formData.admin_id,
        weekday_price: formData.weekday_price || 0,
        friday_price: formData.friday_price || undefined,
        weekend_price: formData.weekend_price || undefined,
        special_price_dates: formData.special_price_dates.filter((d) => d.date && d.price),
      };

      if (isEdit && id) {
        await VillaBasePriceApiClient.updatePrice(parseInt(id), payload);
      } else {
        await VillaBasePriceApiClient.createPrice(payload);
      }

      navigate('/admin/villa-base-prices');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save pricing');
    } finally {
      setSaving(false);
    }
  };

  const addSpecialDate = () => {
    setFormData((prev) => ({
      ...prev,
      special_price_dates: [...prev.special_price_dates, { date: '', price: 0, note: '' }],
    }));
  };

  const removeSpecialDate = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      special_price_dates: prev.special_price_dates.filter((_, i) => i !== index),
    }));
  };

  const updateSpecialDate = (index: number, field: keyof SpecialPriceDate, value: any) => {
    setFormData((prev) => ({
      ...prev,
      special_price_dates: prev.special_price_dates.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const calculateDiscount = (
    specialPrice: number,
    date: string
  ): { percent: number; amount: number; type: string; basePrice: number } | null => {
    if (!date) return null;

    const dateObj = new Date(date);
    const dayOfWeek = dateObj.getDay();

    let basePrice = formData.weekday_price || 0;
    let type = 'weekday';

    // Friday = 5
    if (dayOfWeek === 5) {
      basePrice = formData.friday_price || formData.weekday_price || 0;
      type = 'friday';
    }
    // Saturday = 6
    else if (dayOfWeek === 6) {
      basePrice = formData.weekend_price || formData.weekday_price || 0;
      type = 'weekend';
    }

    if (basePrice === 0 || specialPrice === 0) return null;

    const amount = basePrice - specialPrice;
    const percent = (amount / basePrice) * 100;

    return { percent, amount, type, basePrice };
  };

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <AdminLayout
      title={isEdit ? 'Edit Base Price' : 'Create Base Price'}
      contentClassName="p-0 md:p-0"
    >
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {isEdit ? 'Edit Base Price' : 'Add Base Price'}
            </h1>
            <p className="text-muted-foreground">Configure base pricing for villa bookings</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/admin/villa-base-prices')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Configuration & Pricing */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Configuration & Pricing</CardTitle>
                <CardDescription>
                  Select the villa and set base prices for different days of the week
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isSuperAdmin && (
                  <div className="space-y-2">
                    <Select
                      value={formData.admin_id?.toString() || 'default'}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          admin_id: value === 'default' ? null : parseInt(value),
                        })
                      }
                    >
                      <SelectTrigger id="admin">
                        <SelectValue placeholder="Default (All Admins)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Admin</SelectLabel>

                          <SelectItem value="default">Default (All Admins)</SelectItem>
                          {admins.map((admin) => (
                            <SelectItem key={admin.id} value={admin.id.toString()}>
                              {admin.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Leave empty for default pricing that applies to all admins
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="villa">Villa *</Label>
                  <Select
                    value={formData.property_id?.toString() || ''}
                    onValueChange={(value) =>
                      setFormData({ ...formData, property_id: parseInt(value) })
                    }
                    disabled={isEdit}
                  >
                    <SelectTrigger id="villa">
                      <SelectValue placeholder="Select a villa" />
                    </SelectTrigger>
                    <SelectContent>
                      {villas.map((villa) => (
                        <SelectItem key={villa.id} value={villa.id.toString()}>
                          {villa.nama_villa}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weekday">Weekday Price (Mon-Thu) *</Label>
                  <PriceInput
                    value={formData.weekday_price || 0}
                    onChange={(val) => setFormData({ ...formData, weekday_price: val })}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="friday">Friday Price</Label>
                  <PriceInput
                    value={formData.friday_price || 0}
                    onChange={(val) => setFormData({ ...formData, friday_price: val })}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weekend">Weekend Price (Sat-Sun)</Label>
                  <PriceInput
                    value={formData.weekend_price || 0}
                    onChange={(val) => setFormData({ ...formData, weekend_price: val })}
                    placeholder="0"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Special Date Override Pricing */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Special Date Override Pricing</CardTitle>
                <CardDescription>
                  Configure specific dates with custom pricing that will override the default
                  pricing above for those exact dates.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {formData.special_price_dates.map((item, index) => (
                  <SpecialDateRow
                    key={index}
                    item={item}
                    index={index}
                    onUpdate={updateSpecialDate}
                    onRemove={removeSpecialDate}
                    calculateDiscount={calculateDiscount}
                  />
                ))}

                <Button type="button" variant="outline" onClick={addSpecialDate} className="w-full">
                  <Plus className="mr-2 h-4 w-4" /> Add Special Date
                </Button>

                <p className="text-xs text-muted-foreground">
                  These dates will override the default pricing structure above. Checkout date is
                  never calculated.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update' : 'Create'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/villa-base-prices')}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

// Special Date Row Component
function SpecialDateRow({
  item,
  index,
  onUpdate,
  onRemove,
  calculateDiscount,
}: {
  item: SpecialPriceDate;
  index: number;
  onUpdate: (index: number, field: keyof SpecialPriceDate, value: any) => void;
  onRemove: (index: number) => void;
  calculateDiscount: (
    price: number,
    date: string
  ) => { percent: number; amount: number; type: string; basePrice: number } | null;
}) {
  const [date, setDate] = useState<Date | undefined>(item.date ? new Date(item.date) : undefined);

  const discount = calculateDiscount(item.price, item.date);

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex-1 grid grid-cols-3 gap-3">
          <div className="space-y-2">
            <Label>Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !date && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, 'PPP') : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(newDate) => {
                    setDate(newDate);
                    onUpdate(index, 'date', newDate ? format(newDate, 'yyyy-MM-dd') : '');
                  }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>Override Price *</Label>
            <PriceInput
              value={item.price || 0}
              onChange={(val) => onUpdate(index, 'price', val)}
              placeholder="0"
            />
            {discount && (
              <p className="text-xs text-muted-foreground">
                {discount.type}: {formatRupiah(discount.basePrice)} →
                {discount.percent > 0 ? (
                  <span className="text-green-600 font-semibold">
                    {' '}
                    -{discount.percent.toFixed(1)}%
                  </span>
                ) : (
                  <span className="text-orange-600 font-semibold">
                    {' '}
                    +{Math.abs(discount.percent).toFixed(1)}%
                  </span>
                )}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Note</Label>
            <Input
              placeholder="e.g., Holiday rate"
              value={item.note || ''}
              onChange={(e) => onUpdate(index, 'note', e.target.value)}
            />
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onRemove(index)}
          className="ml-2 text-destructive hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
