import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { ConfigProvider, theme as antTheme } from "antd";
import { Loader2 } from "lucide-react";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./context";

// Auth Components - from new shared pages structure
import { LoginPage } from "./components/shared/pages/auth/login";
import { RegisterPage } from "./components/shared/pages/auth/register";
import { ForgotPasswordPage } from "./components/shared/pages/auth/forgot-password";
import { EmailVerifiedPage } from "./components/shared/pages/auth/email-verified";

// Portal Components - from new structure
import { AdminPortal } from "./components/admin";

// Loading component for auth check
function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="size-8 animate-spin text-muted-foreground" />
    </div>
  );
}

// Protected Route wrapper - requires authentication
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, role, isLoading } = useAuth();
  const location = useLocation();

  // Wait for auth check to complete before deciding
  if (isLoading) {
    return <AuthLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && role !== "admin") {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Auth Route wrapper - redirect authenticated users to their portal
function AuthRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, role, isLoading } = useAuth();

  // Wait for auth check to complete before deciding
  if (isLoading) {
    return <AuthLoading />;
  }

  if (isAuthenticated) {
    if (role && role !== "admin") {
      return <Navigate to="/login" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppContent() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLoginSuccess = () => {
    // After login, redirect based on role
    // The AuthRoute will handle this automatically
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen">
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
              <AdminPortal onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
      </Routes>

      <Toaster position="top-right" />
    </div>
  );
}

const THEME_KEY = "theme";

function AppWithTheme() {
  const [isDark, setIsDark] = useState(() => {
    // Initialize from localStorage or DOM
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark") return true;
    if (savedTheme === "light") return false;
    return document.documentElement.classList.contains("dark");
  });

  useEffect(() => {
    // Sync with DOM on mount
    setIsDark(document.documentElement.classList.contains("dark"));

    // Watch for theme changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === "class") {
          const isCurrentlyDark = document.documentElement.classList.contains("dark");
          setIsDark(isCurrentlyDark);
          // Sync localStorage with DOM changes
          localStorage.setItem(THEME_KEY, isCurrentlyDark ? "dark" : "light");
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, []);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#10b981",
          borderRadius: 8,
        },
      }}
    >
      <AppContent />
    </ConfigProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppWithTheme />
    </AuthProvider>
  );
}
