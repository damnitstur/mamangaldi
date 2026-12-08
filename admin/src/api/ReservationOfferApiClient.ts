import axios, { AxiosInstance } from 'axios';

export type OfferStatus =
  | 'draft'
  | 'sent'
  | 'payment_pending'
  | 'submitted'
  | 'accepted'
  | 'expired'
  | 'cancelled';

export type OfferPaymentMode = 'manual' | 'midtrans' | 'both';

export interface ReservationOffer {
  id: number;
  uuid: string;
  offer_token: string;
  admin_id: number;
  property_id: number;
  booking_link_id: number | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  guest_whatsapp: string | null;
  checkin_date: string;
  checkout_date: string;
  guest_count: number;
  fixed_total_price: number;
  initial_payment_amount: number;
  dp_target_amount: number | null;
  dp_due_date: string | null;
  settlement_due_date: string | null;
  payment_method_mode: OfferPaymentMode;
  payment_url: string | null;
  status: OfferStatus;
  notes: string | null;
  sent_at: string | null;
  accepted_at: string | null;
  expired_at: string | null;
  cancelled_at: string | null;
  reservation_request_id: number | null;
  created_at: string;
  updated_at: string;
  admin?: { id: number; name: string };
  property?: { id: number; name: string };
  booking_link?: { id: number; token: string } | null;
  reservation_request?: { id: number; booking_code: string; status: string } | null;
}

export interface ReservationOfferFormData {
  property_id: number;
  booking_link_id?: number | null;
  guest_name: string;
  guest_email: string;
  guest_phone?: string;
  guest_whatsapp?: string;
  checkin_date: string;
  checkout_date: string;
  guest_count: number;
  fixed_total_price: number;
  initial_payment_amount: number;
  dp_target_amount?: number | null;
  dp_due_date?: string | null;
  settlement_due_date?: string | null;
  payment_method_mode: OfferPaymentMode;
  notes?: string;
}

export interface OfferListParams {
  page?: number;
  per_page?: number;
  status?: OfferStatus | '';
  property_id?: number;
  q?: string;
}

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

const BASE = '/v1/admin/reservation-offers';

export const ReservationOfferApiClient = {
  async list(params: OfferListParams = {}) {
    const p = new URLSearchParams();
    if (params.page)        p.set('page',        String(params.page));
    if (params.per_page)    p.set('per_page',    String(params.per_page));
    if (params.status)      p.set('status',      params.status);
    if (params.property_id) p.set('property_id', String(params.property_id));
    if (params.q)           p.set('q',           params.q);
    const res = await api.get(`${BASE}?${p}`);
    return res.data.data as { data: ReservationOffer[]; current_page: number; last_page: number; total: number };
  },

  async get(id: number) {
    const res = await api.get(`${BASE}/${id}`);
    return res.data.data as { offer: ReservationOffer; offer_url: string };
  },

  async create(data: ReservationOfferFormData) {
    const res = await api.post(BASE, data);
    return res.data.data as ReservationOffer;
  },

  async patch(id: number, data: Partial<ReservationOfferFormData>) {
    const res = await api.patch(`${BASE}/${id}`, data);
    return res.data.data as ReservationOffer;
  },

  async sendOffer(id: number, payload: { channels: ('email'|'whatsapp')[]; email?: string; whatsapp?: string; html_content?: string }) {
    const res = await api.post(`${BASE}/${id}/send`, payload);
    return res.data.data as {
      offer_id: number;
      status: string;
      sent_at: string;
      offer_url: string;
      email_sent: boolean;
      whatsapp: { text: string; url: string } | null;
    };
  },

  async cancel(id: number) {
    const res = await api.post(`${BASE}/${id}/cancel`);
    return res.data as { success: boolean; message: string };
  },

  async destroy(id: number) {
    await api.delete(`${BASE}/${id}`);
  },
};