import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp, TrendingDown, DollarSign, Users,
  ShoppingBag, Calendar, Loader2, AlertCircle, FlaskConical,
} from "lucide-react";
import { isMockEnabled, setMockEnabled, buildMockAdminDashboard } from "../../../lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import {
  BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { getAdminDashboard } from "../../../lib/api/statistics";
import { getAllOrders } from "../../../lib/api/orders";
import { AdminStatusBadge } from "../../shared/components/admin-status";
import { Pagination, paginateData } from "../../ui/pagination";

const TOP_LIST_PAGE_SIZE = 5;
const RECENT_ORDERS_PAGE_SIZE = 10;

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtCurrency = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(2)}M ₫`
    : n >= 1_000
    ? `${(n / 1_000).toFixed(1)}K ₫`
    : `${n.toLocaleString()} ₫`;

const TREND_DAYS: Record<string, number> = {
  "7d": 7, "30d": 30, "90d": 90,
};

const ORDER_STATUS_COLORS: Record<string, string> = {
  Pending: "#f59e0b",
  Processing: "#3B82F6",
  Shipped: "#8b5cf6",
  Delivered: "#10b981",
  Cancelled: "#ef4444",
};

// ── Component ─────────────────────────────────────────────────────────────────

export function ReportsPage() {
  const [trendDaysKey, setTrendDaysKey] = useState("30d");
  const trendDays = TREND_DAYS[trendDaysKey] ?? 30;
  const [useMock, setUseMock] = useState<boolean>(() => isMockEnabled());
  const [recentOrdersPage, setRecentOrdersPage] = useState(1);
  const [recentOrdersPageSize, setRecentOrdersPageSize] = useState(RECENT_ORDERS_PAGE_SIZE);
  const [topProductsPage, setTopProductsPage] = useState(1);
  const [topSellersPage, setTopSellersPage] = useState(1);

  useEffect(() => {
    setRecentOrdersPage(1);
    setTopProductsPage(1);
    setTopSellersPage(1);
  }, [trendDaysKey, useMock]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-dashboard", trendDays, useMock],
    queryFn: () =>
      useMock
        ? Promise.resolve(buildMockAdminDashboard(trendDays))
        : getAdminDashboard(trendDays),
    staleTime: 2 * 60 * 1000,
  });

  const { data: ordersData } = useQuery({
    queryKey: ["admin-orders-report", recentOrdersPage, recentOrdersPageSize],
    queryFn: () => getAllOrders(recentOrdersPage, recentOrdersPageSize),
    staleTime: 2 * 60 * 1000,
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
      <div className="flex flex-col items-center gap-2 py-24 text-destructive">
        <AlertCircle className="size-10" />
        <p>Failed to load report data.</p>
      </div>
    );
  }

  const { revenue, orders, users, products, topSellers, topProducts, revenueTrend } = data;

  const trendChartData = revenueTrend.map((p) => ({
    date: new Date(p.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
    revenue: p.revenue,
    orders: p.orders,
  }));

  // Order status breakdown for pie. Look up color by name (not index) so
  // colors stay stable when one of the buckets is zero and gets filtered out.
  const orderStatusPie = Object.entries({
    Pending: orders.pending,
    Processing: orders.processing,
    Shipped: orders.shipped,
    Delivered: orders.delivered,
    Cancelled: orders.cancelled,
  })
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({
      name,
      value,
      color: ORDER_STATUS_COLORS[name] ?? "#6b7280",
    }));

  // Recent orders from the orders API
  const recentOrders = ordersData?.items ?? [];
  const recentOrdersTotal = ordersData?.totalCount ?? 0;

  const safeTopProductsPage = Math.min(
    topProductsPage,
    Math.max(1, Math.ceil(topProducts.length / TOP_LIST_PAGE_SIZE) || 1),
  );
  const safeTopSellersPage = Math.min(
    topSellersPage,
    Math.max(1, Math.ceil(topSellers.length / TOP_LIST_PAGE_SIZE) || 1),
  );
  const pagedTopProducts = paginateData(topProducts, safeTopProductsPage, TOP_LIST_PAGE_SIZE);
  const pagedTopSellers = paginateData(topSellers, safeTopSellersPage, TOP_LIST_PAGE_SIZE);
  const topProductsRankOffset = (safeTopProductsPage - 1) * TOP_LIST_PAGE_SIZE;
  const topSellersRankOffset = (safeTopSellersPage - 1) * TOP_LIST_PAGE_SIZE;

  const GrowthBadge = ({ pct }: { pct: number | null }) => {
    if (pct === null) return <span className="text-xs text-muted-foreground">No prior data</span>;
    const positive = pct >= 0;
    return (
      <span className={`text-xs flex items-center gap-0.5 ${positive ? "text-green-600" : "text-red-500"}`}>
        {positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
        {Math.abs(pct).toFixed(1)}% vs previous period
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Reports & Analytics</h2>
          <p className="text-muted-foreground">
            Real-time platform metrics
            {useMock && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                <FlaskConical className="size-3" /> Mock data
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = !useMock;
              setUseMock(next);
              setMockEnabled(next);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
              useMock
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
            title="Toggle mock data for testing the reports UI"
          >
            <FlaskConical className="size-4" />
            {useMock ? "Mock: ON" : "Mock: OFF"}
          </button>
          <Select value={trendDaysKey} onValueChange={setTrendDaysKey}>
            <SelectTrigger className="w-[160px]">
              <Calendar className="size-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Revenue</p>
                <p className="text-2xl font-bold mt-1">{fmtCurrency(revenue.total)}</p>
                <GrowthBadge pct={revenue.growthPercent} />
              </div>
              <div className="size-12 rounded-full bg-green-500/10 flex items-center justify-center">
                <DollarSign className="size-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Orders</p>
                <p className="text-2xl font-bold mt-1">{orders.total.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {orders.delivered} delivered · {orders.cancelled} cancelled
                </p>
              </div>
              <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
                <ShoppingBag className="size-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Users</p>
                <p className="text-2xl font-bold mt-1">{users.totalUsers.toLocaleString()}</p>
                <p className="text-xs text-green-600 mt-1">+{users.newUsersThisPeriod} new</p>
              </div>
              <div className="size-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Users className="size-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg. Order Value</p>
                <p className="text-2xl font-bold mt-1">{fmtCurrency(revenue.averageOrderValue)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {products.active} active products
                </p>
              </div>
              <div className="size-12 rounded-full bg-purple-500/10 flex items-center justify-center">
                <TrendingUp className="size-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Chart Tabs ────────────────────────────────────────────────────── */}
      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="status">Order Status</TabsTrigger>
          <TabsTrigger value="recent">Recent Orders</TabsTrigger>
        </TabsList>

        {/* Revenue trend */}
        <TabsContent value="revenue">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Trend</CardTitle>
              <CardDescription>Daily platform revenue over the selected period</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : `${(v / 1_000).toFixed(0)}K`}
                  />
                  <Tooltip formatter={(v: number) => [fmtCurrency(v), "Revenue"]} />
                  <Area type="monotone" dataKey="revenue" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.15} strokeWidth={2} name="Revenue" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Daily orders volume */}
        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>Order Volume</CardTitle>
              <CardDescription>Daily orders placed over the selected period</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip formatter={(v: number) => [v, "Orders"]} />
                  <Bar dataKey="orders" fill="#10b981" radius={[3, 3, 0, 0]} name="Orders" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Order status breakdown */}
        <TabsContent value="status">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Order Status Breakdown</CardTitle>
                <CardDescription>All-time distribution</CardDescription>
              </CardHeader>
              <CardContent>
                {orderStatusPie.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">No orders yet.</p>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie data={orderStatusPie} cx="50%" cy="50%" outerRadius={90} dataKey="value" strokeWidth={2}>
                          {orderStatusPie.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number, name: string) => [v.toLocaleString(), name]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {orderStatusPie.map(({ name, value, color }) => (
                        <div key={name} className="flex items-center gap-2 text-sm">
                          <div className="size-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
                          <span className="text-muted-foreground">{name}</span>
                          <span className="font-medium ml-auto">{value.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status Summary</CardTitle>
                <CardDescription>Progress bars by status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: "Delivered",  count: orders.delivered,  color: ORDER_STATUS_COLORS.Delivered },
                    { label: "Shipped",    count: orders.shipped,    color: ORDER_STATUS_COLORS.Shipped },
                    { label: "Processing", count: orders.processing, color: ORDER_STATUS_COLORS.Processing },
                    { label: "Pending",    count: orders.pending,    color: ORDER_STATUS_COLORS.Pending },
                    { label: "Cancelled",  count: orders.cancelled,  color: ORDER_STATUS_COLORS.Cancelled },
                  ].map(({ label, count, color }) => {
                    const pct = orders.total > 0 ? (count / orders.total) * 100 : 0;
                    return (
                      <div key={label}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{label}</span>
                          <span className="text-muted-foreground">{count} ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Recent orders */}
        <TabsContent value="recent">
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Latest orders across the platform</CardDescription>
            </CardHeader>
            <CardContent>
              {recentOrdersTotal === 0 ? (
                <p className="text-sm text-muted-foreground p-8 text-center">No orders found.</p>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-md border">
                    <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground text-left">
                        <th className="py-2 pr-4 font-medium">Order #</th>
                        <th className="py-2 pr-4 font-medium">Total</th>
                        <th className="py-2 pr-4 font-medium">Status</th>
                        <th className="py-2 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((order: any) => {
                        const status: string = (order.status ?? "").toLowerCase();
                        return (
                          <tr key={order.orderId} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                            <td className="py-2.5 pr-4 font-mono text-xs">{order.orderNumber}</td>
                            <td className="py-2.5 pr-4 font-semibold">{fmtCurrency(order.totalAmount ?? 0)}</td>
                            <td className="py-2.5 pr-4">
                              <AdminStatusBadge status={status} />
                            </td>
                            <td className="py-2.5 text-muted-foreground">
                              {order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                  <Pagination
                    current={recentOrdersPage}
                    pageSize={recentOrdersPageSize}
                    total={recentOrdersTotal}
                    onChange={(page, size) => {
                      setRecentOrdersPage(page);
                      setRecentOrdersPageSize(size);
                    }}
                    pageSizeOptions={[10, 20, 50]}
                    className="border-t"
                  />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Top Performers ────────────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Products</CardTitle>
            <CardDescription>Best sellers by revenue this period</CardDescription>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground p-8 text-center">No sales data yet.</p>
            ) : (
              <>
                <div className="space-y-3">
                  {pagedTopProducts.map((product, i) => (
                    <div key={product.productId} className="flex items-center gap-3">
                      <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-sm font-semibold">{topProductsRankOffset + i + 1}</span>
                      </div>
                    {product.thumbnailUrl && (
                      <img src={product.thumbnailUrl} alt={product.productName} className="size-8 rounded object-cover shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{product.productName}</p>
                      <p className="text-xs text-muted-foreground">{product.unitsSold} units</p>
                    </div>
                    <span className="font-semibold text-sm text-primary shrink-0">{fmtCurrency(product.revenue)}</span>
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

        <Card>
          <CardHeader>
            <CardTitle>Top Sellers</CardTitle>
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
                      <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-sm font-semibold">{topSellersRankOffset + i + 1}</span>
                      </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{seller.sellerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {seller.totalOrders} orders · {seller.totalProductsSold} units
                      </p>
                    </div>
                    <span className="font-semibold text-sm text-primary shrink-0">{fmtCurrency(seller.totalRevenue)}</span>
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
      </div>

      {/* ── Users & Products summary ──────────────────────────────────────── */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-3xl font-bold tabular-nums">{users.totalUsers.toLocaleString()}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Buyers</p>
                <p className="font-semibold tabular-nums mt-0.5">{users.totalBuyers.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Sellers</p>
                <p className="font-semibold tabular-nums mt-0.5">{users.totalSellers.toLocaleString()}</p>
              </div>
              <div className="col-span-2 pt-1 border-t border-border/60">
                <p className="text-xs text-green-600 dark:text-green-400">New this period</p>
                <p className="font-semibold tabular-nums mt-0.5 text-green-600 dark:text-green-400">
                  +{users.newUsersThisPeriod}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Products</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-3xl font-bold tabular-nums">{products.total.toLocaleString()}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Active</p>
                <p className="font-semibold tabular-nums mt-0.5">{products.active.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-red-500">Out of stock</p>
                <p className="font-semibold tabular-nums mt-0.5 text-red-500">{products.outOfStock}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Revenue vs Prev. Period</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-3xl font-bold tabular-nums">{fmtCurrency(revenue.total)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Previous</p>
                <p className="font-semibold tabular-nums mt-0.5">{fmtCurrency(revenue.previousPeriod)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Change</p>
                <p
                  className={`font-semibold tabular-nums mt-0.5 ${
                    revenue.growthPercent === null
                      ? "text-muted-foreground"
                      : revenue.growthPercent >= 0
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-500"
                  }`}
                >
                  {revenue.growthPercent === null
                    ? "—"
                    : `${revenue.growthPercent >= 0 ? "+" : ""}${revenue.growthPercent.toFixed(1)}%`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
