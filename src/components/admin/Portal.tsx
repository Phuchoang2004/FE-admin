import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { Shield } from "lucide-react";
import {
  AppstoreOutlined,
  DashboardOutlined,
  ShoppingOutlined,
  FileTextOutlined,
  UserOutlined,
  BarChartOutlined,
  MonitorOutlined,
  TagOutlined,
} from "@ant-design/icons";
import { DashboardLayout, ProfileLayout } from "../layouts";
import { ProfilePage } from "../shared/pages/profile/page";
import { ChangePasswordPage } from "../shared/pages/auth/change-password/page";
import { DashboardPage } from "./dashboard/page";
import { UsersPage } from "./users/page";
import { ProductsPage } from "./products/page";
import { OrdersPage } from "./orders/page";
import { ReportsPage } from "./reports/page";
import { CategoriesPage } from "./categories/page";
import { MonitoringPage } from "./monitoring/page";
import { CouponsPage } from "./coupons/page";

interface AdminPortalProps {
  onLogout: () => void;
}

const adminMenuItems = [
  { key: "dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
  { key: "users", icon: <UserOutlined />, label: "Users" },
  { key: "products", icon: <ShoppingOutlined />, label: "Products" },
  { key: "categories", icon: <AppstoreOutlined />, label: "Categories" },
  { key: "orders", icon: <FileTextOutlined />, label: "Orders" },
  { key: "coupons", icon: <TagOutlined />, label: "Coupons" },
  { key: "reports", icon: <BarChartOutlined />, label: "Reports" },
  { key: "monitoring", icon: <MonitorOutlined />, label: "Monitoring" },
];

const AdminLogo = () => (
  <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg p-1.5">
    <Shield className="size-5 text-white" />
  </div>
);

// Map route paths to menu keys
const getMenuKeyFromPath = (pathname: string): string => {
  const path = pathname.replace(/^\/+/, "") || "dashboard";
  return path;
};

export function AdminPortal({ onLogout }: AdminPortalProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const currentKey = getMenuKeyFromPath(location.pathname);

  const handleMenuClick = (key: string) => {
    if (key === "dashboard") {
      navigate("/");
    } else {
      navigate(`/${key}`);
    }
  };

  const handleNavigate = (page: string) => {
    if (page === "dashboard") {
      navigate("/");
    } else {
      navigate(`/${page}`);
    }
  };

  // Profile page has its own layout
  if (location.pathname === "/profile") {
    return (
      <ProfileLayout
        logo={<AdminLogo />}
        title="Admin Dashboard"
        onBack={() => navigate("/")}
      >
        <ProfilePage
          onNavigate={handleNavigate}
          onLogout={onLogout}
        />
      </ProfileLayout>
    );
  }

  // Change password page also uses the profile layout so users can navigate
  // back to /profile via the same chrome (and stay logged in).
  if (location.pathname === "/change-password") {
    return (
      <ProfileLayout
        logo={<AdminLogo />}
        title="Admin Dashboard"
        onBack={() => navigate("/profile")}
      >
        <ChangePasswordPage
          onBack={() => navigate("/profile")}
          onSuccess={() => navigate("/profile")}
        />
      </ProfileLayout>
    );
  }

  return (
    <DashboardLayout
      menuItems={adminMenuItems}
      selectedKey={currentKey}
      onMenuClick={handleMenuClick}
      logo={<AdminLogo />}
      title="Admin Dashboard"
      onProfileClick={() => navigate("/profile")}
      onLogout={onLogout}
    >
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/coupons" element={<CouponsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/monitoring" element={<MonitoringPage />} />
      </Routes>
    </DashboardLayout>
  );
}
