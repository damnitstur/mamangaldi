import axios, { AxiosInstance } from 'axios';

export interface Permission {
  id: number;
  name: string;
  description?: string;
}

export interface Role {
  id: number;
  name: string;
  guard_name?: string;
  created_at: string;
  updated_at: string;
  permissions?: Permission[];
}

export interface RoleResponse {
  success: boolean;
  message: string;
  data: {
    role?: Role;
    roles?: Role[];
    permissions?: Record<string, Permission[]>;
  };
}

interface ListRolesParams {
  page?: number;
  limit?: number;
  'filter[search]'?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

interface CreateRoleData {
  name: string;
  guard_name?: string;
  permissions?: string[];
}

interface UpdateRoleData {
  name?: string;
  guard_name?: string;
  permissions?: string[];
}

class RoleApiClient {
  private api: AxiosInstance;
  // Use environment variable or fallback to localhost/api (standard config)
  private baseURL = import.meta.env.VITE_API_URL || '/api';
  private apiPath = '/v1/admin/roles'; // Remove /api prefix since VITE_API_URL usually includes it? 
  // Wait, standard practice in this project seems: VITE_API_URL = http://localhost/api
  // And path is /v1/admin/roles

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
   * Get all roles
   */
  async getRoles(filters?: Record<string, any>) {
    try {

      const params = new URLSearchParams();

      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== null && value !== undefined && value !== '') {
            params.append(key, String(value));
          }
        });
      }

      const response = await this.api.get<RoleResponse>(this.apiPath, { params });

      return response.data.data.roles || [];
    } catch (error: any) {
      console.error('[Roles] Error loading roles:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Get all available roles (simplified, no permissions)
   */
  async getAllRoles() {
    try {

      const response = await this.api.get<RoleResponse>(`${this.apiPath}/all`);

      return response.data.data.roles || [];
    } catch (error: any) {
      console.error('[Roles] Error loading all roles:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Get single role by ID
   */
  async getRole(roleId: number) {
    try {

      const response = await this.api.get<RoleResponse>(`${this.apiPath}/${roleId}`);

      return response.data.data.role;
    } catch (error: any) {
      console.error('[Roles] Error loading role:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Create new role
   */
  async createRole(data: CreateRoleData) {
    try {

      const response = await this.api.post<RoleResponse>(this.apiPath, data);

      return response.data.data.role;
    } catch (error: any) {
      console.error('[Roles] Error creating role:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Update role
   */
  async updateRole(roleId: number, data: UpdateRoleData) {
    try {

      const response = await this.api.put<RoleResponse>(`${this.apiPath}/${roleId}`, data);

      return response.data.data.role;
    } catch (error: any) {
      console.error('[Roles] Error updating role:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Delete role
   */
  async deleteRole(roleId: number) {
    try {

      const response = await this.api.delete<RoleResponse>(`${this.apiPath}/${roleId}`);

      return response.data;
    } catch (error: any) {
      console.error('[Roles] Error deleting role:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Assign permissions to role
   */
  async assignPermissions(roleId: number, permissions: string[]) {
    try {

      const response = await this.api.post<RoleResponse>(`${this.apiPath}/${roleId}/permissions`, {
        permissions
      });

      return response.data.data.role;
    } catch (error: any) {
      console.error('[Roles] Error assigning permissions:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Get all available permissions
   */
  async getPermissions() {
    try {

      const response = await this.api.get<RoleResponse>(`${this.apiPath}/permissions`);

      return response.data.data.permissions || {};
    } catch (error: any) {
      console.error('[Roles] Error loading permissions:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  /**
   * Delete multiple roles in bulk
   */
  async bulkDeleteRoles(roleIds: number[]) {
    try {

      const requests = roleIds.map(roleId =>
        this.api.delete<RoleResponse>(`${this.apiPath}/${roleId}`)
      );

      const responses = await Promise.all(requests);

      return responses;
    } catch (error: any) {
      console.error('[Roles] Error bulk deleting roles:', error.message);
      throw error;
    }
  }
}

export default new RoleApiClient();
