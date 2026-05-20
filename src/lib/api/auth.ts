import { api, ApiResponse } from "./client";

export type UserProfile = {
  userId: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  avatarUrl?: string;
  bio?: string;
  preferredLanguage?: string;
  preferredCurrency?: string;
  timezone?: string;
  emailVerified: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  roles: string[];
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
  expiresAt: string;
};

export type LoginPayload = {
  identifier: string;
  password: string;
};

export type RegisterPayload = {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  phone?: string;
  acceptTerms: boolean;
  role?: "buyer" | "seller" | "admin";
};

export type UserUpdatePayload = {
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  avatarUrl?: string;
  bio?: string;
  preferredLanguage?: string;
  preferredCurrency?: string;
  timezone?: string;
};

const unwrapData = <T>(response: ApiResponse<T> | Record<string, any>): T | undefined => {
  return response?.data 
};

const unwrapMessage = (response: ApiResponse<unknown> | Record<string, any>): string | undefined => {
  return response?.message 
};

// The backend returns role names as strings ("admin", "seller", "buyer").
// Older responses used numeric indexes — keep a fallback so both shapes work.
const ROLE_NAME_BY_INDEX: Record<number, string> = { 0: "buyer", 1: "seller", 2: "admin" };
const mapRoles = (roles: unknown): string[] => {
  if (!Array.isArray(roles)) return [];
  return roles
    .map((role) => {
      if (typeof role === "string") return role.trim().toLowerCase();
      if (typeof role === "number") return ROLE_NAME_BY_INDEX[role] ?? "";
      return "";
    })
    .filter((role) => role.length > 0);
};

const mapUserProfile = (profile: any): UserProfile => ({
  userId: profile?.userId ?? profile?.UserId ?? 0,
  email: profile?.email ?? profile?.Email ?? "",
  username: profile?.username ?? profile?.Username ?? "",
  firstName: profile?.firstName ?? profile?.FirstName ?? "",
  lastName: profile?.lastName ?? profile?.LastName ?? "",
  phone: profile?.phone ?? profile?.Phone,
  dateOfBirth: profile?.dateOfBirth ?? profile?.DateOfBirth,
  gender: profile?.gender ?? profile?.Gender,
  avatarUrl: profile?.avatarUrl ?? profile?.AvatarUrl,
  bio: profile?.bio ?? profile?.Bio,
  preferredLanguage: profile?.preferredLanguage ?? profile?.PreferredLanguage,
  preferredCurrency: profile?.preferredCurrency ?? profile?.PreferredCurrency,
  timezone: profile?.timezone ?? profile?.Timezone,
  emailVerified: profile?.emailVerified ?? profile?.EmailVerified ?? false,
  status: profile?.status ?? profile?.Status ?? "",
  createdAt: profile?.createdAt ?? profile?.CreatedAt ?? "",
  updatedAt: profile?.updatedAt ?? profile?.UpdatedAt ?? "",
  roles: mapRoles(profile?.roles ?? profile?.Roles),
});

const mapAuthResponse = (response: any): AuthResponse => ({
  accessToken: response?.accessToken ?? response?.AccessToken ?? "",
  refreshToken: response?.refreshToken ?? response?.RefreshToken ?? "",
  user: mapUserProfile(response?.user ?? response?.User),
  expiresAt: response?.expiresAt ?? response?.ExpiresAt ?? "",
});

export const login = async (payload: LoginPayload): Promise<AuthResponse> => {
  const res = await api.post<ApiResponse<AuthResponse>>("/auth/login", payload);
  const data = unwrapData<AuthResponse>(res.data);
  if (!data) throw new Error(unwrapMessage(res.data) || "Login failed");
  return mapAuthResponse(data);
};

export const register = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const res = await api.post<ApiResponse<AuthResponse>>("/auth/register", payload);
  const data = unwrapData<AuthResponse>(res.data);
  if (!data) throw new Error(unwrapMessage(res.data) || "Registration failed");
  return mapAuthResponse(data);
};

export const getProfile = async (): Promise<UserProfile> => {
  const res = await api.get<ApiResponse<UserProfile>>("/users/profile");
  const data = unwrapData<UserProfile>(res.data);
  if (!data) throw new Error("Failed to fetch profile");
  return mapUserProfile(data);
};

export const updateProfile = async (payload: UserUpdatePayload): Promise<UserProfile> => {
  const res = await api.put<ApiResponse<UserProfile>>("/users/profile", payload);
  const data = unwrapData<UserProfile>(res.data);
  if (!data) throw new Error(unwrapMessage(res.data) || "Failed to update profile");
  return mapUserProfile(data);
};

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};

export const changePassword = async (payload: ChangePasswordPayload): Promise<string> => {
  const res = await api.post<ApiResponse<unknown>>("/auth/change-password", payload);
  return unwrapMessage(res.data) || "Password changed successfully";
};
