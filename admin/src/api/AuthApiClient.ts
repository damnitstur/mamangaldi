import axios, { AxiosInstance } from 'axios';

/**
 * User Auth API Client
 * Handles USER (admin) login and authentication
 * Uses session-based auth via web middleware
 */

// Types
export interface LoginRequest {
  email: string;
  password: string;
  turnstileToken?: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  whatsapp_number: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role?: string;
    roles?: string[];
    permissions?: string[];
    avatar?: string;
    google_email?: string;
    is_active?: boolean;
    pendingTask?: any;
    hasCompletedTask?: boolean;
  };
  data?: {
    token: string;
    user: {
      id: number;
      name: string;
      email: string;
      role?: string;
      avatar?: string;
      google_email?: string;
      is_active?: boolean;
      admin_group?: string;
      roles?: string[];
      permissions?: string[];
      pendingTask?: any;
    hasCompletedTask?: boolean;
    };
  };
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  data: {
    user: {
      id: number;
      name: string;
      email: string;
      created_at: string;
    };
  };
}

export interface MeResponse {
  success: boolean;
  message: string;
  data: {
    user: {
      id: number;
      name: string;
      email: string;
      avatar?: string;
      google_email?: string;
      is_active: boolean;
      admin_group?: string;
      role?: string;
      roles?: string[];
      permissions?: string[];
      created_at?: string;
      last_seen_at?: string;
      pendingTask?: any;
    hasCompletedTask?: boolean;
    };
  };
  user?: any;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

class AuthApiClient {
  private api: AxiosInstance;
  private baseURL = import.meta.env.DEV
    ? ''  // Development: use relative paths, Vite proxy handles /api → localhost:8081
    : window.location.origin;  // Production: use absolute URL to current domain

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      withCredentials: true,
    });

    // Add request interceptor to include token in every request
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  /**
   * Store token in localStorage
   * The interceptor will automatically include it in all requests
   */
  private setToken(token: string): void {
    localStorage.setItem('auth_token', token);
  }

  /**
   * Remove token from localStorage
   */
  private clearToken(): void {
    localStorage.removeItem('auth_token');
  }

  async login(data: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await this.api.post<any>('/api/auth/login', data);
      const responseData = response.data;
      const token = responseData.token || responseData.data?.token;

      if (token) {
        this.setToken(token);
        console.log('AuthApiClient.login() - Token stored in localStorage');
      }

      return responseData;
    } catch (error: any) {
      console.error('AuthApiClient.login() - Error:', {
        message: error.response?.data?.message || error.message,
        status: error.response?.status,
        data: error.response?.data,
      })
      throw {
        message: error.response?.data?.message || 'Login failed',
        status: error.response?.status,
        errors: error.response?.data?.errors || {},
      };
    }
  }
  /**
   * Verify OTP code for Admin Login
   */
  async verifyOtp(otpToken: string, code: string, rememberDevice: boolean = false): Promise<any> {
    try {
      const response = await this.api.post<any>('/api/auth/admin/verify-otp', {
        otp_token: otpToken,
        code,
        remember_device: rememberDevice,
      });
      const responseData = response.data;

      if (responseData.data?.token) {
        this.setToken(responseData.data.token);
        console.log('AuthApiClient.verifyOtp() - Token stored in localStorage');
      }

      return responseData;
    } catch (error: any) {
      console.error('AuthApiClient.verifyOtp() - Error:', {
        message: error.response?.data?.message || error.message,
        status: error.response?.status,
      });
      throw {
        message: error.response?.data?.message || 'Verification failed',
        status: error.response?.status,
        errors: error.response?.data?.errors || {},
      };
    }
  }

  /**
   * Revoke the current trusted device cookie and DB session
   */
  async revokeCurrentDevice(): Promise<any> {
    try {
      const response = await this.api.post<any>('/api/auth/admin/trusted-devices/revoke-current');
      return response.data;
    } catch (error: any) {
      console.error('AuthApiClient.revokeCurrentDevice() - Error:', {
        message: error.response?.data?.message || error.message,
        status: error.response?.status,
      });
      throw {
        message: error.response?.data?.message || 'Failed to revoke trusted device',
        status: error.response?.status,
      };
    }
  }  /**
   * Resend OTP verification code
   */
  async resendOtp(otpToken: string): Promise<any> {
    try {
      const response = await this.api.post<any>('/api/auth/admin/resend-otp', {
        otp_token: otpToken,
      });
      return response.data;
    } catch (error: any) {
      console.error('AuthApiClient.resendOtp() - Error:', {
        message: error.response?.data?.message || error.message,
        status: error.response?.status,
      });
      throw {
        message: error.response?.data?.message || 'Resending code failed',
        status: error.response?.status,
        errors: error.response?.data?.errors || {},
      };
    }
  }

  /**
   * Register user baru
   */
  async register(data: RegisterRequest): Promise<RegisterResponse> {
    try {
      const response = await this.api.post<RegisterResponse>('/register', data);
      return response.data;
    } catch (error: any) {
      throw {
        message: error.response?.data?.message || 'Registration failed',
        status: error.response?.status,
        errors: error.response?.data?.errors || {},
      };
    }
  }

  /**
   * Get current user profile (admin)
   */
  async me(): Promise<MeResponse> {
    try {
      const response = await this.api.get<any>('/api/auth/me');
      const resData = response.data;
      const user = resData.user || resData.data?.user;
      return {
        success: true,
        message: 'Success',
        data: {
          user,
        },
      };
    } catch (error: any) {
      const status = error.response?.status;
      const message = error.response?.data?.message || error.message || 'Failed to get profile';

      throw {
        message,
        status,
        errors: error.response?.data?.errors || {},
      };
    }
  }

  /**
   * Logout (admin)
   */
  async logout(): Promise<LogoutResponse> {
    try {
      await this.api.post<any>('/api/auth/logout').catch(() => {});
    } finally {
      this.clearToken();
    }
    return { success: true, message: 'Logged out' };
  }
}

let authApiClientInstance: AuthApiClient | null = null;

/**
 * Get singleton instance of AuthApiClient
 * Prevents multiple instances even with HMR
 */
function getAuthApiClient(): AuthApiClient {
  if (!authApiClientInstance) {
    authApiClientInstance = new AuthApiClient();
  }
  return authApiClientInstance;
}

export const authApiClient = getAuthApiClient();
