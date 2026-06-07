import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Users, ShoppingBag, DollarSign, Package,
  TrendingUp, TrendingDown, Loader2, AlertCircle, Store,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { getAdminDashboard } from "../../../lib/api/statistics";
import { Pagination, paginateData } from "../../ui/pagination";

const TOP_LIST_PAGE_SIZE = 5;

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtCurrency = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(2)}M ₫`
    : n >= 1_000
    ? `${(n / 1_000).toFixed(1)}K ₫`
    : `${n.toLocaleString()} ₫`;

function GrowthBadge({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-xs text-muted-foreground">No prior data</span>;
  const positive = pct >= 0;
  return (
    <span className={`text-xs flex items-center gap-0.5 ${positive ? "text-green-600" : "text-red-500"}`}>
      {positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
      {Math.abs(pct).toFixed(1)}% vs previous period
    </span>
  );
}

const ORDER_STATUS_COLORS = [
  { label: "Pending",    key: "pending"    as const, color: "#f59e0b" },
  { label: "Processing", key: "processing" as const, color: "#3B82F6" },
  { label: "Shipped",    key: "shipped"    as const, color: "#8b5cf6" },
  { label: "Delivered",  key: "delivered"  as const, color: "#10b981" },
  { label: "Cancelled",  key: "cancelled"  as const, color: "#ef4444" },
];

// ── Component ─────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const [topSellersPage, setTopSellersPage] = useState(1);
  const [topProductsPage, setTopProductsPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => getAdminDashboard(30),
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <AlertCircle className="size-10 text-destructive" />
        <p className="text-muted-foreground">Failed to load dashboard data.</p>
      </div>
    );
  }

  const { revenue, orders, users, products, topSellers, topProducts, revenueTrend } = data;

  const safeTopSellersPage = Math.min(
    topSellersPage,
    Math.max(1, Math.ceil(topSellers.length / TOP_LIST_PAGE_SIZE) || 1),
  );
  const safeTopProductsPage = Math.min(
    topProductsPage,
    Math.max(1, Math.ceil(topProducts.length / TOP_LIST_PAGE_SIZE) || 1),
  );
  const pagedTopSellers = paginateData(topSellers, safeTopSellersPage, TOP_LIST_PAGE_SIZE);
  const pagedTopProducts = paginateData(topProducts, safeTopProductsPage, TOP_LIST_PAGE_SIZE);
  const topSellersRankOffset = (safeTopSellersPage - 1) * TOP_LIST_PAGE_SIZE;
  const topProductsRankOffset = (safeTopProductsPage - 1) * TOP_LIST_PAGE_SIZE;

  const trendChartData = revenueTrend.map((p) => ({
    date: new Date(p.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
    revenue: p.revenue,
    orders: p.orders,
  }));

  const orderPieData = ORDER_STATUS_COLORS
    .map(({ label, key, color }) => ({ name: label, value: orders[key], color }))
    .filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Admin Dashboard</h2>
        <p className="text-muted-foreground">Platform-wide metrics and monitoring (last 30 days)</p>
      </div>

      {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Revenue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Platform Revenue</CardTitle>
            <DollarSign className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fmtCurrency(revenue.total)}</div>
            <GrowthBadge pct={revenue.growthPercent} />
            <p className="text-xs text-muted-foreground mt-1">
              Prev period: {fmtCurrency(revenue.previousPeriod)}
            </p>
          </CardContent>
        </Card>

        {/* Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingBag className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orders.total.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Pending: {orders.pending} · Delivered: {orders.delivered}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Avg. value: {fmtCurrency(revenue.averageOrderValue)}
            </p>
          </CardContent>
        </Card>

        {/* Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.totalUsers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Buyers: {users.totalBuyers.toLocaleString()} · Sellers: {users.totalSellers}
            </p>
            <p className="text-xs text-green-600 mt-0.5">+{users.newUsersThisPeriod} new this period</p>
          </CardContent>
        </Card>

        {/* Products */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.total.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">Active: {products.active.toLocaleString()}</p>
            {products.outOfStock > 0 && (
              <p className="text-xs text-red-500 mt-0.5">{products.outOfStock} out of stock</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Revenue + Pie ─────────────────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Daily platform revenue over the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={trendChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) =>
                    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : `${(v / 1_000).toFixed(0)}K`
                  }
                />
                <Tooltip formatter={(v: number) => [fmtCurrency(v), "Revenue"]} />
                <Area
                  type="monotone" dataKey="revenue"
                  stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.15} strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order Status</CardTitle>
            <CardDescription>Distribution across statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {orderPieData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No order data yet.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={orderPieData} cx="50%" cy="50%"
                      outerRadius={70} dataKey="value" strokeWidth={2}
                    >
                      {orderPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number, name: string) => [v.toLocaleString(), name]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-2">
                  {orderPieData.map(({ name, value, color }) => (
                    <div key={name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <div className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
                        <span>{name}</span>
                      </div>
                      <span className="text-muted-foreground">{value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Daily Orders Line Chart ───────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Order Volume</CardTitle>
          <CardDescription>Orders placed per day over the last 30 days</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trendChartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip formatter={(v: number) => [v, "Orders"]} />
              <Line type="monotone" dataKey="orders" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* ── Top Sellers & Top Products ────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="size-4" />
              Top Sellers
            </CardTitle>
            <CardDescription>Highest revenue sellers this period</CardDescription>
          </CardHeader>
          <CardContent>
            {topSellers.length === 0 ? (
              <p className="text-sm text-muted-foreground p-8 text-center">No seller data yet.</p>
            ) : (
              <>
                <div className="space-y-3">
                  {pagedTopSellers.map((seller, i) => (
                    <div key={seller.sellerId} className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground w-5 text-right shrink-0">
                        {topSellersRankOffset + i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{seller.sellerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {seller.totalOrders} orders · {seller.totalProductsSold} units
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-primary shrink-0">
                        {fmtCurrency(seller.totalRevenue)}
                      </span>
                    </div>
                  ))}
                </div>
                {topSellers.length > TOP_LIST_PAGE_SIZE && (
                  <Pagination
                    current={safeTopSellersPage}
                    pageSize={TOP_LIST_PAGE_SIZE}
                    total={topSellers.length}
                    onChange={(page) => setTopSellersPage(page)}
                    showSizeChanger={false}
                    className="border-t"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-4" />
              Top Products
            </CardTitle>
            <CardDescription>Best selling products platform-wide</CardDescription>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground p-8 text-center">No product data yet.</p>
            ) : (
              <>
                <div className="space-y-3">
                  {pagedTopProducts.map((product, i) => (
                    <div key={product.productId} className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground w-5 text-right shrink-0">
                        {topProductsRankOffset + i + 1}
                      </span>
                      {product.thumbnailUrl && (
                        <img
                          src={product.thumbnailUrl}
                          alt={product.productName}
                          className="size-8 rounded object-cover shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{product.productName}</p>
                        <p className="text-xs text-muted-foreground">{product.unitsSold} units sold</p>
                      </div>
                      <span className="text-sm font-semibold text-primary shrink-0">
                        {fmtCurrency(product.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
                {topProducts.length > TOP_LIST_PAGE_SIZE && (
                  <Pagination
                    current={safeTopProductsPage}
                    pageSize={TOP_LIST_PAGE_SIZE}
                    total={topProducts.length}
                    onChange={(page) => setTopProductsPage(page)}
                    showSizeChanger={false}
                    className="border-t"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
