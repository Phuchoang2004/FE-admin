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
  roles: number[];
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
  return response?.data ?? response?.Data;
};

const unwrapMessage = (response: ApiResponse<unknown> | Record<string, any>): string | undefined => {
  return response?.message ?? response?.Message;
};

const mapRoles = (roles: unknown): number[] => {
  if (!Array.isArray(roles)) return [];
  return roles
    .map((role) => Number(role))
    .filter((role) => Number.isInteger(role));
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
