import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApiClient } from '../api/AuthApiClient';
import { getUserPermissions, rolePermissionMapping } from '../config/rolePermissions';
import { MOCK_ADMIN_USER, MOCK_AUTH_TOKEN, isMockEnabled } from '../mock';

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  avatar?: string;
  google_email?: string;
  is_active?: boolean;
  admin_group?: string;
  created_at?: string;
  last_seen_at?: string;
  pendingTask?: {
    id: number;
    taskType: string;
    title: string;
    isCompleted: boolean;
  } | null;
  /** True bila editor sudah pernah menyelesaikan task (dari /me atau login) */
  hasCompletedTask?: boolean;
};

/**
 * Kebenaran tunggal untuk gate editor: selesai hanya bila tidak ada task aktif
 * DAN sudah pernah menyelesaikan task (server-truth, bukan flag localStorage).
 */
export function isEditorTaskDone(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.pendingTask) return user.pendingTask.isCompleted === true;
  return user.hasCompletedTask === true;
}

type AuthContextType = {
  user: AuthUser | null;
  userPermissions: string[];
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, turnstileToken?: string) => Promise<any>;
  verifyOtp: (otpToken: string, code: string, rememberDevice?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  revokeCurrentDevice: () => Promise<void>;
  loginAsDev: () => void;
  /** Ambil ulang /me dari server (mis. setelah task selesai / dibuka ulang admin) */
  refreshAuth: () => Promise<void>;
  /** Developer-only: role being impersonated, null = use real permissions */
  overrideRole: string | null;
  setOverrideRole: (role: string | null) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [realPermissions, setRealPermissions] = useState<string[]>([]);
  const [overrideRole, setOverrideRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Effective permissions: use override if developer is impersonating a role
  const userPermissions = overrideRole
    ? (rolePermissionMapping[overrideRole] ?? [])
    : realPermissions;

  // Setup dark mode detection and apply .dark class to HTML element
  useEffect(() => {
    const applyDarkMode = () => {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    applyDarkMode();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addListener((e) => {
      if (e.matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    });

    return () => {
      mediaQuery.removeListener((e) => {
        if (e.matches) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      });
    };
  }, []);

  const refreshAuth = useCallback(async () => {
    setIsLoading(true);
      try {
        // Only check auth if we have a token
        const token = localStorage.getItem('auth_token');
        if (!token) {
          if (isMockEnabled()) {
            console.log('AuthContext: Mode dev offline aktif, auto-login mock admin...');
            localStorage.setItem('auth_token', MOCK_AUTH_TOKEN);
            setUser(MOCK_ADMIN_USER);
            setRealPermissions(['*']);
            setIsLoading(false);
            return;
          }
          console.log('AuthContext: No token, user not authenticated');
          setIsLoading(false);
          return;
        }

        // Only check auth if we're not on a public page
        const currentPath = window.location.pathname;
        if (currentPath.startsWith('/booking/')) {
          console.log('AuthContext: Public booking page, skipping auth check');
          setIsLoading(false);
          return;
        }

        console.log('AuthContext: Checking auth with token...');
        const response = await authApiClient.me();
        if (response.success && response.data) {
          // Ensure roles is always an array
          const rolesFromBackend = response.data.user.roles;
          let rolesList: string[] = [];
          if (Array.isArray(rolesFromBackend)) {
            rolesList = rolesFromBackend.map((r: any) => typeof r === 'string' ? r : (r?.name || r)) as string[];
          }

          const userData = {
            id: response.data.user.id,
            name: response.data.user.name,
            email: response.data.user.email,
            role: response.data.user.role || (rolesList.includes('editor') ? 'editor' : 'admin'),
            roles: rolesList,
            google_email: response.data.user.google_email,
            avatar: response.data.user.avatar,
            pendingTask: response.data.user.pendingTask || null,
            hasCompletedTask: response.data.user.hasCompletedTask === true,
          };

          // Prefer permissions provided by API (adminMe)
          // Do NOT fallback to hardcoded mapping - permissions must come from backend
          let permissions: string[] = [];
          const apiPermissions = response.data.user.permissions;
          if (Array.isArray(apiPermissions)) {
            permissions = apiPermissions as string[];
          }
          // If no permissions from API, keep empty array - no fallback to hardcoded roles

          // Only update state if data actually changed to prevent re-renders
          setUser(prev => {
            if (JSON.stringify(prev) === JSON.stringify(userData)) {
              return prev;
            }
            return userData;
          });

          setRealPermissions(permissions);
          console.log('AuthContext: Auth check successful, user:', userData.email);
        }
      } catch (error: any) {
        console.error('AuthContext: Auth check failed:', error);
        if (isMockEnabled()) {
          console.log('AuthContext: Fallback ke mock admin user (mode dev offline)');
          localStorage.setItem('auth_token', MOCK_AUTH_TOKEN);
          setUser(MOCK_ADMIN_USER);
          setRealPermissions(['*']);
          return;
        }
        // Token may be invalid, clear it
        localStorage.removeItem('auth_token');
        setUser(null);
        setRealPermissions([]);
      } finally {
        setIsLoading(false);
      }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email: string, password: string, turnstileToken?: string) => {
    try {
      console.log('AuthContext.login(): Attempting login...');
      // Flag lama penanda selesai tidak dipakai lagi (gate pakai server-truth) — bersihkan.
      localStorage.removeItem('editor_task_completed');
      const response = await authApiClient.login({ email, password, turnstileToken });
      
      const userPayload = response.user || response.data?.user;
      if (userPayload) {
        const rolesList = Array.isArray(userPayload.roles)
          ? userPayload.roles.map((r: any) => typeof r === 'string' ? r : r.name || r)
          : [userPayload.role || 'admin'];

        const userData = {
          id: userPayload.id,
          name: userPayload.name,
          email: userPayload.email,
          role: userPayload.role || (rolesList.includes('editor') ? 'editor' : 'admin'),
          roles: rolesList,
          google_email: userPayload.google_email,
          avatar: userPayload.avatar || '',
          pendingTask: userPayload.pendingTask || null,
          hasCompletedTask: userPayload.hasCompletedTask === true,
        };

        setUser(userData);
        setRealPermissions(userPayload.permissions || ['*']);
        console.log('AuthContext.login(): User logged in successfully:', userData.email);
      }

      return response;
    } catch (error) {
      console.error('AuthContext.login(): Login error:', error);
      throw error;
    }
  };

  const verifyOtp = async (otpToken: string, code: string, rememberDevice: boolean = false) => {
    try {
      console.log('AuthContext.verifyOtp(): Sending verification request...');
      const response = await authApiClient.verifyOtp(otpToken, code, rememberDevice);
      if (response.success && response.data?.user) {
        console.log('AuthContext.verifyOtp(): OTP verified, setting user profile...');
        
        const rolesFromBackend = response.data.user.roles;
        let rolesList: string[] = [];
        if (Array.isArray(rolesFromBackend)) {
          rolesList = rolesFromBackend.map((r: any) => typeof r === 'string' ? r : r.name || r);
        }

        const userData = {
          id: response.data.user.id,
          name: response.data.user.name,
          email: response.data.user.email,
          roles: rolesList,
          google_email: response.data.user.google_email,
          avatar: response.data.user.avatar,
        };

        let permissions: string[] = [];
        const apiPermissions = response.data.user.permissions;
        if (Array.isArray(apiPermissions)) {
          permissions = apiPermissions as string[];
        }

        setUser(userData);
        setRealPermissions(permissions);
        setOverrideRole(null); // reset impersonation
        console.log('AuthContext.verifyOtp(): Auth completed, navigating to /admin...');

        navigate('/admin');
      }
    } catch (error) {
      console.error('AuthContext.verifyOtp(): Verification error:', error);
      throw error;
    }
  };

  const revokeCurrentDevice = async () => {
    try {
      await authApiClient.revokeCurrentDevice();
      console.log('AuthContext.revokeCurrentDevice(): Device untrusted successfully.');
    } catch (error) {
      console.error('AuthContext.revokeCurrentDevice(): Error revoking device:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('AuthContext.logout(): Attempting logout...');
      await authApiClient.logout();
    } catch (error) {
      console.error('AuthContext.logout(): Logout API error (ignored):', error);
      // Continue with cleanup even if API fails
    } finally {
      console.log('AuthContext.logout(): Clearing user state and navigating to /login...');
      localStorage.removeItem('editor_task_completed');
      localStorage.removeItem('mock_user_role');
      localStorage.removeItem('editor_task_draft');
      localStorage.removeItem('editor_task_step');
      localStorage.removeItem('editor_task_prop_idx');
      setUser(null);
      setRealPermissions([]);
      setOverrideRole(null);
      navigate('/login');
    }
  };

  const loginAsDev = () => {
    console.log('AuthContext: loginAsDev dipanggil...');
    localStorage.setItem('auth_token', MOCK_AUTH_TOKEN);
    setUser(MOCK_ADMIN_USER);
    setRealPermissions(['*']);
    setOverrideRole(null);
    navigate('/admin');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userPermissions,
        isLoading,
        isAuthenticated: !!user,
        login,
        verifyOtp,
        logout,
        setUser,
        revokeCurrentDevice,
        loginAsDev,
        overrideRole,
        setOverrideRole,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
