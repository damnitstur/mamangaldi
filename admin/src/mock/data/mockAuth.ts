import { AuthUser } from "@/context/AuthContext";

export const MOCK_ADMIN_USER: AuthUser = {
  id: 1,
  name: "Admin Developer",
  email: "admin@mamangaldi.com",
  roles: ["super_admin", "admin"],
  permissions: ["*"],
  avatar: "",
  google_email: "admin@mamangaldi.com",
  is_active: true,
  admin_group: "Super Admin",
  created_at: "2024-01-01T00:00:00Z",
  last_seen_at: new Date().toISOString(),
};

export const MOCK_AUTH_TOKEN = "mock_jwt_token_mamangaldi_dev_offline";
