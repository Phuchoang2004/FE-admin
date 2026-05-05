// Mock data toggle for the admin reports/dashboard so the UI can be
// demoed/tested without depending on real DB data.
import type { AdminDashboard } from "./api/statistics";

const STORAGE_KEY = "admin:useMockStats";

export const isMockEnabled = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

export const setMockEnabled = (on: boolean): void => {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, "1");
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore quota errors
  }
};

const buildTrend = (days: number) => {
  const points: { date: string; revenue: number; orders: number }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const base = 4_500_000 + (days - i) * 80_000;
    const noise = Math.sin(i * 0.5) * 800_000 + (i % 7) * 220_000;
    const revenue = Math.max(800_000, Math.round(base + noise));
    const orders = Math.max(8, Math.round(revenue / 240_000));
    points.push({ date: d.toISOString(), revenue, orders });
  }
  return points;
};

export const buildMockAdminDashboard = (trendDays: number): AdminDashboard => {
  const trend = buildTrend(trendDays);
  const totalRevenue = trend.reduce((s, p) => s + p.revenue, 0);
  const totalOrders = trend.reduce((s, p) => s + p.orders, 0);
  const previous = Math.round(totalRevenue * 0.79);
  return {
    revenue: {
      total: totalRevenue,
      previousPeriod: previous,
      growthPercent: previous > 0 ? Math.round(((totalRevenue - previous) / previous) * 1000) / 10 : null,
      averageOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
    },
    orders: {
      total: totalOrders,
      pending: Math.round(totalOrders * 0.07),
      processing: Math.round(totalOrders * 0.10),
      shipped: Math.round(totalOrders * 0.16),
      delivered: Math.round(totalOrders * 0.60),
      cancelled: Math.round(totalOrders * 0.07),
    },
    users: {
      totalUsers: 2_847,
      totalSellers: 184,
      totalBuyers: 2_663,
      newUsersThisPeriod: 92,
    },
    products: {
      total: 1_240,
      active: 1_087,
      outOfStock: 64,
    },
    topSellers: [
      { sellerId: 1, sellerName: "Vogue Boutique",      totalOrders: 312, totalRevenue: 78_400_000, totalProductsSold: 528 },
      { sellerId: 2, sellerName: "Urban Threads Co.",   totalOrders: 287, totalRevenue: 64_950_000, totalProductsSold: 461 },
      { sellerId: 3, sellerName: "ShoeWorld Vietnam",   totalOrders: 219, totalRevenue: 58_320_000, totalProductsSold: 318 },
      { sellerId: 4, sellerName: "Bag & Beyond",        totalOrders: 174, totalRevenue: 42_180_000, totalProductsSold: 240 },
      { sellerId: 5, sellerName: "Modern Outfitters",   totalOrders: 158, totalRevenue: 38_900_000, totalProductsSold: 222 },
    ],
    topProducts: [
      { productId: 1, productName: "Premium Cotton T-Shirt",   sku: "CLOTH-101", unitsSold: 412, revenue: 49_440_000, thumbnailUrl: null },
      { productId: 2, productName: "Slim Fit Denim Jeans",     sku: "JEAN-202",  unitsSold: 318, revenue: 76_320_000, thumbnailUrl: null },
      { productId: 3, productName: "Running Sneakers Pro",     sku: "SHOE-404",  unitsSold: 264, revenue: 132_000_000, thumbnailUrl: null },
      { productId: 4, productName: "Leather Crossbody Bag",    sku: "BAG-303",   unitsSold: 197, revenue: 59_100_000, thumbnailUrl: null },
      { productId: 5, productName: "Wool Blend Winter Coat",   sku: "COAT-505",  unitsSold: 142, revenue: 85_200_000, thumbnailUrl: null },
    ],
    revenueTrend: trend,
  };
};
