import { api, type ApiResponse } from "./client";

// ── Types matching backend AdminDashboardDto ──────────────────────────────────

export type RevenueTrendPoint = {
  date: string;
  revenue: number;
  orders: number;
};

export type TopProduct = {
  productId: number;
  productName: string;
  sku: string;
  unitsSold: number;
  revenue: number;
  thumbnailUrl?: string | null;
};

export type TopSeller = {
  sellerId: number;
  sellerName: string;
  totalOrders: number;
  totalRevenue: number;
  totalProductsSold: number;
};

export type AdminDashboard = {
  revenue: {
    total: number;
    previousPeriod: number;
    growthPercent: number | null;
    averageOrderValue: number;
  };
  orders: {
    total: number;
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  users: {
    totalUsers: number;
    totalSellers: number;
    totalBuyers: number;
    newUsersThisPeriod: number;
  };
  products: {
    total: number;
    active: number;
    outOfStock: number;
  };
  topSellers: TopSeller[];
  topProducts: TopProduct[];
  revenueTrend: RevenueTrendPoint[];
};

// ── Helper ────────────────────────────────────────────────────────────────────

const unwrap = <T>(res: { data: ApiResponse<T> }): T => {
  const d = res.data?.data;
  if (d === undefined || d === null) throw new Error(res.data?.message ?? "No data");
  return d;
};

// ── API call ──────────────────────────────────────────────────────────────────

export const getAdminDashboard = async (trendDays = 30): Promise<AdminDashboard> => {
  const res = await api.get<ApiResponse<AdminDashboard>>("/statistics/admin", {
    params: { trendDays },
  });
  return unwrap(res);
};
