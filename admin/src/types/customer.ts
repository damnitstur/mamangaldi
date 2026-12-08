export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  whatsapp_number: string | null;
  avatar_url: string | null;
  google_id: string | null;
  google_email: string | null;
  oauth_provider: string | null;
  oauth_data: any | null;
  preferences: any | null;
  metadata: any | null;
  is_active: boolean;
  is_verified: boolean;
  email_verified_at: string | null;
  last_login_at: string | null;
  last_login_ip: string | null;
  last_activity_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}
