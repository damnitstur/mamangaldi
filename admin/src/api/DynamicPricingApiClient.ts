import axios, { AxiosInstance } from 'axios';

// ─── Base Prices ────────────────────────────────────────────────────────────

export interface BasePrice {
  id: number;
  villa_id: number;          // listing_villarian.id
  weekday_price: number;     // Sun–Thu
  friday_price: number;
  saturday_price: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  villa?: { id: number; nama_villa: string };
}

// ─── Pricing Rules ───────────────────────────────────────────────────────────

export type PricingRuleType = 'percentage' | 'fixed';
export type PricingRuleDayType = 'all' | 'weekday' | 'friday' | 'saturday';

export interface PricingRule {
  id: number;
  villa_id: number;
  name: string;
  rule_type: PricingRuleType;       // 'percentage' | 'fixed'
  day_type: PricingRuleDayType;     // which days it applies to
  value: number;                    // discount amount / percentage
  start_date?: string | null;
  end_date?: string | null;
  min_nights?: number | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// ─── Promotions ───────────────────────────────────────────────────────────────

export type PromotionType = 'percentage' | 'fixed';

export interface Promotion {
  id: number;
  villa_id: number;
  name: string;
  code?: string | null;
  promotion_type: PromotionType;
  value: number;
  start_date?: string | null;
  end_date?: string | null;
  max_uses?: number | null;
  uses_count?: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// ─── Client ──────────────────────────────────────────────────────────────────

class DynamicPricingApiClient {
  private api: AxiosInstance;
  private baseURL = '';
  private adminPath = '/api/v1/admin';

  constructor() {
    this.api = axios.create({ baseURL: this.baseURL, timeout: 30000 });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        throw error;
      }
    );
  }

  // ── Base Prices ─────────────────────────────────────────────────────────────

  getBasePrice = async (villaId: number) => {
    const res = await this.api.get<{ success: boolean; data: BasePrice }>(
      `${this.adminPath}/villas/${villaId}/base-price`
    );
    return res.data.data;
  };

  saveBasePrice = async (villaId: number, data: Partial<BasePrice>) => {
    const res = await this.api.post<{ success: boolean; data: BasePrice }>(
      `${this.adminPath}/villas/${villaId}/base-price`,
      data
    );
    return res.data.data;
  };

  // ── Pricing Rules ────────────────────────────────────────────────────────────

  getPricingRules = async (villaId: number) => {
    const res = await this.api.get<{ success: boolean; data: PricingRule[] }>(
      `${this.adminPath}/villas/${villaId}/pricing-rules`
    );
    return res.data.data;
  };

  createPricingRule = async (villaId: number, data: Partial<PricingRule>) => {
    const res = await this.api.post<{ success: boolean; data: PricingRule }>(
      `${this.adminPath}/villas/${villaId}/pricing-rules`,
      data
    );
    return res.data.data;
  };

  updatePricingRule = async (villaId: number, ruleId: number, data: Partial<PricingRule>) => {
    const res = await this.api.put<{ success: boolean; data: PricingRule }>(
      `${this.adminPath}/villas/${villaId}/pricing-rules/${ruleId}`,
      data
    );
    return res.data.data;
  };

  deletePricingRule = async (villaId: number, ruleId: number) => {
    await this.api.delete(`${this.adminPath}/villas/${villaId}/pricing-rules/${ruleId}`);
  };

  togglePricingRule = async (villaId: number, ruleId: number) => {
    const res = await this.api.patch<{ success: boolean; data: PricingRule }>(
      `${this.adminPath}/villas/${villaId}/pricing-rules/${ruleId}/toggle`
    );
    return res.data.data;
  };

  // ── Promotions ───────────────────────────────────────────────────────────────

  getPromotions = async (villaId: number) => {
    const res = await this.api.get<{ success: boolean; data: Promotion[] }>(
      `${this.adminPath}/villas/${villaId}/promotions`
    );
    return res.data.data;
  };

  createPromotion = async (villaId: number, data: Partial<Promotion>) => {
    const res = await this.api.post<{ success: boolean; data: Promotion }>(
      `${this.adminPath}/villas/${villaId}/promotions`,
      data
    );
    return res.data.data;
  };

  updatePromotion = async (villaId: number, promoId: number, data: Partial<Promotion>) => {
    const res = await this.api.put<{ success: boolean; data: Promotion }>(
      `${this.adminPath}/villas/${villaId}/promotions/${promoId}`,
      data
    );
    return res.data.data;
  };

  deletePromotion = async (villaId: number, promoId: number) => {
    await this.api.delete(`${this.adminPath}/villas/${villaId}/promotions/${promoId}`);
  };

  togglePromotion = async (villaId: number, promoId: number) => {
    const res = await this.api.patch<{ success: boolean; data: Promotion }>(
      `${this.adminPath}/villas/${villaId}/promotions/${promoId}/toggle`
    );
    return res.data.data;
  };
}

export const dynamicPricingApiClient = new DynamicPricingApiClient();
export default dynamicPricingApiClient;
