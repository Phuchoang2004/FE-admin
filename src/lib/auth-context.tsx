// Re-export from the new context folder for backward compatibility
// All auth context functionality has been moved to src/context/auth-context.tsx
export { AuthProvider, useAuth, getAccessToken } from "../context/auth-context";
export type { UserRole } from "../context/auth-context";


