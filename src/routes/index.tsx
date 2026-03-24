import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";

// Auth Pages
import { LoginPage } from "../components/shared/pages/auth/login/page";
import { RegisterPage } from "../components/shared/pages/auth/register/page";
import { ForgotPasswordPage } from "../components/shared/pages/auth/forgot-password/page";
import { EmailVerifiedPage } from "../components/shared/pages/auth/email-verified/page";

// Portal Components
import { AdminPortal } from "../components/admin";

// Protected Route wrapper - requires authentication
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && role !== "admin") {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Auth Route wrapper - redirect authenticated users to their portal
export function AuthRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, role } = useAuth();

  if (isAuthenticated) {
    if (role && role !== "admin") {
      return <Navigate to="/login" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

interface AppRoutesProps {
  onLogout: () => void;
}

export function AppRoutes({ onLogout }: AppRoutesProps) {
  const navigate = useNavigate();

  const handleLoginSuccess = () => {
    // After login, redirect based on role (AuthRoute will handle)
  };

  return (
    <Routes>
      {/* Auth Routes - accessible only when not logged in */}
      <Route
        path="/login"
        element={
          <AuthRoute>
            <LoginPage
              onSwitchToRegister={() => navigate("/register")}
              onForgotPassword={() => navigate("/forgot-password")}
              onLoginSuccess={handleLoginSuccess}
            />
          </AuthRoute>
        }
      />
      <Route
        path="/register"
        element={
          <AuthRoute>
            <RegisterPage
              onSwitchToLogin={() => navigate("/login")}
              onRegisterSuccess={() => navigate("/email-verified")}
            />
          </AuthRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <AuthRoute>
            <ForgotPasswordPage
              onBack={() => navigate("/login")}
              onSubmit={() => navigate("/login")}
            />
          </AuthRoute>
        }
      />
      <Route
        path="/email-verified"
        element={
          <AuthRoute>
            <EmailVerifiedPage onContinue={() => navigate("/login")} />
          </AuthRoute>
        }
      />

      {/* Admin Portal Routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AdminPortal onLogout={onLogout} />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
