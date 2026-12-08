import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import FixedPriceQuoteApiClient, { FixedPriceQuoteFormData } from '@/api/FixedPriceQuoteApiClient';
import { villaApiClient } from '@/api/VillaApiClient';
import { format } from 'date-fns';

interface Customer {
  id: number;
  name: string;
  email: string;
}

export default function FixedPriceQuoteFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  // State
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Form data
  const [formData, setFormData] = useState<Partial<FixedPriceQuoteFormData>>({
    payment_type: 'dp',
    status: 'pending',
  });

  // Options
  const [villas, setVillas] = useState<any[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    loadVillas();
    loadCustomers();
    if (isEdit && id) {
      loadQuote(parseInt(id));
    }
  }, [id]);

  const loadVillas = async () => {
    try {
      const response = await villaApiClient.getVillas(1, 1000);
      setVillas(response.data?.items || []);
    } catch (err) {
      console.error('Failed to load villas:', err);
    }
  };

  const loadCustomers = async () => {
    try {
      // TODO: Replace with actual customer API when available
      // For now, using mock data
      setCustomers([]);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const loadQuote = async (quoteId: number) => {
    try {
      setLoading(true);
      const quote = await FixedPriceQuoteApiClient.getQuote(quoteId);

      setFormData({
        customer_id: quote.customer_id,
        villa_id: quote.villa_id,
        checkin_date: format(new Date(quote.checkin_date), 'yyyy-MM-dd'),
        checkout_date: format(new Date(quote.checkout_date), 'yyyy-MM-dd'),
        quoted_price: quote.quoted_price,
        payment_type: quote.payment_type,
        uang_muka: quote.uang_muka,
        expires_at: quote.expires_at ? format(new Date(quote.expires_at), 'yyyy-MM-dd') : undefined,
        notes: quote.notes,
        status: quote.status,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load quote');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError('');

      const data = {
        ...formData,
        customer_id: formData.customer_id!,
        villa_id: formData.villa_id!,
        checkin_date: formData.checkin_date!,
        checkout_date: formData.checkout_date!,
        quoted_price: formData.quoted_price!,
        payment_type: formData.payment_type!,
      };

      if (isEdit && id) {
        await FixedPriceQuoteApiClient.updateQuote(parseInt(id), data);
      } else {
        await FixedPriceQuoteApiClient.createQuote(data as FixedPriceQuoteFormData);
      }

      navigate('/admin/fixed-price-quotes');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to save quote');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof FixedPriceQuoteFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <AdminLayout title={isEdit ? 'Edit Quote' : 'Create Quote'} contentClassName="p-0 md:p-0">
      <div className="flex-1 p-4 md:p-8 overflow-auto">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h2 className="text-3xl font-bold tracking-tight">
              {isEdit ? 'Edit' : 'Create'} Fixed Price Quote
            </h2>
            <p className="text-muted-foreground">
              {isEdit ? 'Update' : 'Create a new'} fixed price quote for a customer
            </p>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Quote Details */}
            <Card>
              <CardHeader>
                <CardTitle>Quote Details</CardTitle>
                <CardDescription>Basic information about the quote</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="customer_id">Customer *</Label>
                    <Select
                      value={formData.customer_id?.toString()}
                      onValueChange={(value) => updateField('customer_id', parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id.toString()}>
                            {customer.email} - {customer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {customers.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        No customers available. Please create a customer first.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="villa_id">Villa *</Label>
                    <Select
                      value={formData.villa_id?.toString()}
                      onValueChange={(value) => updateField('villa_id', parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select villa" />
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
                    <Label htmlFor="checkin_date">Check-in Date *</Label>
                    <Input
                      id="checkin_date"
                      type="date"
                      value={formData.checkin_date || ''}
                      onChange={(e) => updateField('checkin_date', e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="checkout_date">Check-out Date *</Label>
                    <Input
                      id="checkout_date"
                      type="date"
                      value={formData.checkout_date || ''}
                      onChange={(e) => updateField('checkout_date', e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quoted_price">Quoted Price (Rp) *</Label>
                    <PriceInput
                      value={formData.quoted_price || 0}
                      onChange={(val) => updateField('quoted_price', val)}
                      placeholder="0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expires_at">Quote Expires At</Label>
                    <Input
                      id="expires_at"
                      type="date"
                      value={formData.expires_at || ''}
                      onChange={(e) => updateField('expires_at', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Leave empty for no expiration</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes for Customer</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes || ''}
                    onChange={(e) => updateField('notes', e.target.value)}
                    rows={3}
                    placeholder="Add any notes for the customer..."
                  />
                </div>
              </CardContent>
            </Card>

            {/* Payment Information */}
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
                <CardDescription>Payment type and down payment details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="payment_type">Payment Type *</Label>
                    <Select
                      value={formData.payment_type}
                      onValueChange={(value: 'dp' | 'full') => updateField('payment_type', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dp">Down Payment (DP)</SelectItem>
                        <SelectItem value="full">Full Payment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.payment_type === 'dp' && (
                    <div className="space-y-2">
                      <Label htmlFor="uang_muka">Down Payment Amount (Rp)</Label>
                      <PriceInput
                        value={formData.uang_muka || 0}
                        onChange={(val) => updateField('uang_muka', val)}
                        placeholder="0"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Status */}
            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
                <CardDescription>Quote status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: any) => updateField('status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="accepted">Accepted</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/admin/fixed-price-quotes')}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEdit ? 'Update' : 'Create'} Quote
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
