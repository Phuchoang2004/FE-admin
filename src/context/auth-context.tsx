import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import Cookies from "js-cookie";
import { login as apiLogin, register as apiRegister, getProfile, updateProfile, UserProfile, LoginPayload, RegisterPayload, UserUpdatePayload } from "../lib/api";

export type UserRole = "buyer" | "seller" | "admin";

interface AuthState {
  user: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextType extends AuthState {
  login: (credentials: LoginPayload) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateUserProfile: (data: UserUpdatePayload) => Promise<UserProfile>;
  setRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const USER_KEY = "user";
const ROLE_KEY = "user_role";
const APP_ROLE: UserRole = "admin";

const ROLE_VALUE_MAP: Record<UserRole, number> = {
  buyer: 0,
  seller: 1,
  admin: 2,
};

const INVALID_CREDENTIALS_ERROR = "Invalid credentials";

const hasRequiredRole = (user: UserProfile | null, requiredRole: UserRole = APP_ROLE): boolean => {
  const roles = user?.roles ?? [];
  return roles.includes(ROLE_VALUE_MAP[requiredRole]);
};

const hasNoRoleData = (user: UserProfile | null): boolean => {
  return (user?.roles?.length ?? 0) === 0;
};

const canAccessPortal = (user: UserProfile | null, fallbackRole: UserRole): boolean => {
  if (hasRequiredRole(user)) return true;
  // Some profile responses may omit roles; in that case trust the role already validated at login.
  return hasNoRoleData(user) && fallbackRole === APP_ROLE;
};

const withFallbackRoles = (profile: UserProfile, fallbackRoles: number[]): UserProfile => {
  if (!hasNoRoleData(profile)) return profile;
  return { ...profile, roles: fallbackRoles };
};

const resolveRole = (user: UserProfile | null, preferredRole: UserRole = APP_ROLE): UserRole => {
  const roles = user?.roles ?? [];
  if (roles.length === 0) return preferredRole;
  if (roles.includes(ROLE_VALUE_MAP[preferredRole])) return preferredRole;
  if (roles.includes(ROLE_VALUE_MAP.admin)) return "admin";
  if (roles.includes(ROLE_VALUE_MAP.seller)) return "seller";
  return "buyer";
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: APP_ROLE,
    isAuthenticated: false,
    isLoading: true,
  });

  // Initialize auth state from cookies/storage
  useEffect(() => {
    const initAuth = async () => {
      const token = Cookies.get(TOKEN_KEY);
      const savedRole = (localStorage.getItem(ROLE_KEY) as UserRole) || APP_ROLE;
      
      if (token) {
        try {
          const profile = await getProfile();
          if (!canAccessPortal(profile, savedRole)) {
            clearAuth();
            setState({
              user: null,
              role: APP_ROLE,
              isAuthenticated: false,
              isLoading: false,
            });
            return;
          }
          const role = hasNoRoleData(profile) ? savedRole : resolveRole(profile, savedRole);
          const profileWithRoles = withFallbackRoles(profile, [ROLE_VALUE_MAP[role]]);
          localStorage.setItem(ROLE_KEY, role);
          setState({
            user: profileWithRoles,
            role,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch {
          // Token invalid, clear auth
          clearAuth();
          setState({
            user: null,
            role: APP_ROLE,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      } else {
        setState({
          user: null,
          role: savedRole,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    };

    initAuth();
  }, []);

  const clearAuth = () => {
    Cookies.remove(TOKEN_KEY);
    Cookies.remove(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ROLE_KEY);
  };

  const login = async (credentials: LoginPayload) => {
    const response = await apiLogin(credentials);
    if (!hasRequiredRole(response.user)) {
      clearAuth();
      throw new Error(INVALID_CREDENTIALS_ERROR);
    }
    const nextRole = resolveRole(response.user, APP_ROLE);
    
    // Store tokens
    Cookies.set(TOKEN_KEY, response.accessToken, { expires: 7 });
    Cookies.set(REFRESH_TOKEN_KEY, response.refreshToken, { expires: 30 });
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    localStorage.setItem(ROLE_KEY, nextRole);
    
    setState((prev) => ({
      ...prev,
      user: response.user,
      role: nextRole,
      isAuthenticated: true,
    }));

    // Fetch full profile after login to get complete user data
    try {
      const fullProfile = await getProfile();
      if (!canAccessPortal(fullProfile, nextRole)) {
        clearAuth();
        setState({
          user: null,
          role: APP_ROLE,
          isAuthenticated: false,
          isLoading: false,
        });
        throw new Error(INVALID_CREDENTIALS_ERROR);
      }
      const fullRole = hasNoRoleData(fullProfile) ? nextRole : resolveRole(fullProfile, nextRole);
      const fullProfileWithRoles = withFallbackRoles(fullProfile, response.user.roles);
      setState((prev) => ({
        ...prev,
        user: fullProfileWithRoles,
        role: fullRole,
      }));
      localStorage.setItem(USER_KEY, JSON.stringify(fullProfileWithRoles));
      localStorage.setItem(ROLE_KEY, fullRole);
    } catch {
      // Silently fail - basic user info is still available
    }
  };

  const register = async (data: RegisterPayload) => {
    const response = await apiRegister(data);
    if (!hasRequiredRole(response.user)) {
      clearAuth();
      throw new Error(INVALID_CREDENTIALS_ERROR);
    }
    const nextRole = resolveRole(response.user, APP_ROLE);
    
    // Store tokens
    Cookies.set(TOKEN_KEY, response.accessToken, { expires: 7 });
    Cookies.set(REFRESH_TOKEN_KEY, response.refreshToken, { expires: 30 });
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    localStorage.setItem(ROLE_KEY, nextRole);
    
    setState((prev) => ({
      ...prev,
      user: response.user,
      role: nextRole,
      isAuthenticated: true,
    }));

    // Fetch full profile after register to get complete user data
    try {
      const fullProfile = await getProfile();
      if (!canAccessPortal(fullProfile, nextRole)) {
        clearAuth();
        setState({
          user: null,
          role: APP_ROLE,
          isAuthenticated: false,
          isLoading: false,
        });
        throw new Error(INVALID_CREDENTIALS_ERROR);
      }
      const fullRole = hasNoRoleData(fullProfile) ? nextRole : resolveRole(fullProfile, nextRole);
      const fullProfileWithRoles = withFallbackRoles(fullProfile, response.user.roles);
      setState((prev) => ({
        ...prev,
        user: fullProfileWithRoles,
        role: fullRole,
      }));
      localStorage.setItem(USER_KEY, JSON.stringify(fullProfileWithRoles));
      localStorage.setItem(ROLE_KEY, fullRole);
    } catch {
      // Silently fail - basic user info is still available
    }
  };

  const logout = () => {
    clearAuth();
    setState((prev) => ({
      ...prev,
      user: null,
      isAuthenticated: false,
    }));
  };

  const refreshProfile = async () => {
    const profile = await getProfile();
    const role = resolveRole(profile, state.role);
    setState((prev) => ({
      ...prev,
      user: profile,
      role,
    }));
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    localStorage.setItem(ROLE_KEY, role);
  };

  const updateUserProfile = async (data: UserUpdatePayload) => {
    const updatedProfile = await updateProfile(data);
    const role = resolveRole(updatedProfile, state.role);
    setState((prev) => ({
      ...prev,
      user: updatedProfile,
      role,
    }));
    localStorage.setItem(USER_KEY, JSON.stringify(updatedProfile));
    localStorage.setItem(ROLE_KEY, role);
    return updatedProfile;
  };

  const setRole = (role: UserRole) => {
    localStorage.setItem(ROLE_KEY, role);
    setState((prev) => ({
      ...prev,
      role,
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        register,
        logout,
        refreshProfile,
        updateUserProfile,
        setRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function getAccessToken(): string | undefined {
  return Cookies.get(TOKEN_KEY);
}
