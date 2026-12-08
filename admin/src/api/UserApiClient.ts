import axios, { AxiosInstance } from 'axios';

export interface User {
  id: number;
  name: string;
  email: string;
  whatsapp_number?: string;
  is_active: boolean;
  admin_group?: string;
  avatar?: string;
  last_seen_at?: string;
  created_at: string;
  updated_at: string;
  roles?: string[];
}

export interface UserResponse {
  success: boolean;
  message: string;
  data: {
    user?: User;
    users?: User[];
    pagination?: {
      total: number;
      per_page: number;
      current_page: number;
      last_page: number;
    };
  };
}

interface ListUsersParams {
  page?: number;
  limit?: number;
  'filter[search]'?: string;
  'filter[role]'?: string;
  'filter[is_active]'?: boolean;
  'filter[admin_group]'?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

interface CreateUserData {
  name: string;
  email: string;
  password: string;
  whatsapp_number?: string;
  is_active?: boolean;
  roles?: string[];
}

interface UpdateUserData {
  name?: string;
  email?: string;
  password?: string;
  whatsapp_number?: string;
  is_active?: boolean;
  admin_group?: string;
  roles?: string[];
}

class UserApiClient {
  private api: AxiosInstance;
  private baseURL = import.meta.env.VITE_API_URL || '/api';
  private apiPath = '/v1/admin/users';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
    });

    // Add token to all requests
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle errors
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

  /**
   * Get all users with pagination and filters
   */
  async getUsers(page: number = 1, limit: number = 20, filters?: Record<string, any>) {
    try {

      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== null && value !== undefined && value !== '') {
            params.append(key, String(value));
          }
        });
      }

      const response = await this.api.get<UserResponse>(this.apiPath, { params });

      // Normalize roles to array of strings for frontend consistency
      const data = response.data.data;
      if (data.users && Array.isArray(data.users)) {
        data.users = data.users.map((u: any) => {
          const roles = u.roles || [];
          const roleNames = Array.isArray(roles)
            ? roles.map((r: any) => (typeof r === 'string' ? r : r?.name || '')).filter(Boolean)
            : [];
          return {
            ...u,
            roles: roleNames,
          };
        });
      }

      return data;
    } catch (error: any) {
      console.error('[Users] Error loading users:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Get single user by ID
   */
  async getUser(userId: number) {
    try {

      const response = await this.api.get<UserResponse>(`${this.apiPath}/${userId}`);

      if (!response.data || response.data.success === false) {
        throw new Error(response.data?.message || 'Failed to load user');
      }

      return response.data.data?.user;
    } catch (error: any) {
      console.error('[Users] Error loading user:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Create new user
   */
  async createUser(data: CreateUserData) {
    try {

      const response = await this.api.post<UserResponse>(this.apiPath, data);

      if (!response.data || response.data.success === false) {
        throw new Error(response.data?.message || 'Failed to create user');
      }

      return response.data.data?.user;
    } catch (error: any) {
      console.error('[Users] Error creating user:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(userId: number, data: UpdateUserData) {
    try {

      const response = await this.api.put<UserResponse>(`${this.apiPath}/${userId}`, data);

      if (!response.data || response.data.success === false) {
        throw new Error(response.data?.message || 'Failed to update user');
      }

      return response.data.data?.user;
    } catch (error: any) {
      console.error('[Users] Error updating user:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Delete (deactivate) user
   */
  async deleteUser(userId: number) {
    try {

      const response = await this.api.delete<UserResponse>(`${this.apiPath}/${userId}`);

      return response.data;
    } catch (error: any) {
      console.error('[Users] Error deleting user:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Assign roles to user
   */
  async assignRoles(userId: number, roles: string[]) {
    try {

      const response = await this.api.post<UserResponse>(`${this.apiPath}/${userId}/roles`, {
        roles
      });

      if (!response.data || response.data.success === false) {
        throw new Error(response.data?.message || 'Failed to assign roles');
      }

      return response.data.data?.user;
    } catch (error: any) {
      console.error('[Users] Error assigning roles:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Assign permissions to user
   */
  async assignPermissions(userId: number, permissions: string[]) {
    try {

      const response = await this.api.post<UserResponse>(`${this.apiPath}/${userId}/permissions`, {
        permissions
      });

      return response.data;
    } catch (error: any) {
      console.error('[Users] Error assigning permissions:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Delete multiple users in bulk
   */
  async bulkDeleteUsers(userIds: number[]) {
    try {

      const requests = userIds.map(userId =>
        this.api.delete<UserResponse>(`${this.apiPath}/${userId}`)
      );

      const responses = await Promise.all(requests);

      return responses;
    } catch (error: any) {
      console.error('[Users] Error bulk deleting users:', error.message);
      throw error;
    }
  }

  /**
   * Get user statistics
   */
  async getStats() {
    try {

      const response = await this.api.get<UserResponse>(`${this.apiPath}/stats`);

      return response.data.data;
    } catch (error: any) {
      console.error('[Users] Error loading stats:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Get all available roles
   */
  async getRoles() {
    try {

      const response = await this.api.get<any>(`${this.apiPath}/roles`);

      return response.data.data.roles || [];
    } catch (error: any) {
      console.error('[Users] Error loading roles:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Update logged-in user profile (name and email)
   */
  async updateProfile(data: { name: string; email: string }): Promise<any> {
    try {
      const response = await this.api.put<any>('/auth/admin/profile', data);
      return response.data;
    } catch (error: any) {
      console.error('[Users] Error updating profile:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Change logged-in user password
   */
  async changePassword(data: {
    current_password: string;
    new_password: string;
    new_password_confirmation: string;
  }): Promise<any> {
    try {
      const response = await this.api.post<any>('/auth/admin/change-password', data);
      return response.data;
    } catch (error: any) {
      console.error('[Users] Error changing password:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Upload avatar for logged-in user
   */
  async uploadAvatar(file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const response = await this.api.post<any>('/auth/admin/avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      console.error('[Users] Error uploading avatar:', error.response?.data?.message || error.message);
      throw error;
    }
  }
}

export default new UserApiClient();
