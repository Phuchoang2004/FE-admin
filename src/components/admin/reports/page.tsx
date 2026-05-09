import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp, TrendingDown, DollarSign, Users, Package,
  ShoppingBag, Calendar, Loader2, AlertCircle, FlaskConical,
} from "lucide-react";
import { isMockEnabled, setMockEnabled, buildMockAdminDashboard } from "../../../lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Badge } from "../../ui/badge";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { getAdminDashboard } from "../../../lib/api/statistics";
import { getAllOrders } from "../../../lib/api/orders";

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

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-dashboard", trendDays, useMock],
    queryFn: () =>
      useMock
        ? Promise.resolve(buildMockAdminDashboard(trendDays))
        : getAdminDashboard(trendDays),
    staleTime: 2 * 60 * 1000,
  });

  const { data: ordersData } = useQuery({
    queryKey: ["admin-orders-report"],
    queryFn: () => getAllOrders(1, 100),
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
  const recentOrders = ordersData?.items?.slice(0, 10) ?? [];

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
              <CardDescription>Last 10 orders across the platform</CardDescription>
            </CardHeader>
            <CardContent>
              {recentOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No orders found.</p>
              ) : (
                <div className="overflow-x-auto">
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
                        const statusColor: Record<string, string> = {
                          delivered: "bg-green-500/10 text-green-700 dark:text-green-400",
                          shipped: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
                          processing: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
                          confirmed: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
                          created: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
                          cancelled: "bg-red-500/10 text-red-700 dark:text-red-400",
                          failed: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
                        };
                        const status: string = (order.status ?? "").toLowerCase();
                        return (
                          <tr key={order.orderId} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                            <td className="py-2.5 pr-4 font-mono text-xs">{order.orderNumber}</td>
                            <td className="py-2.5 pr-4 font-semibold">{fmtCurrency(order.totalAmount ?? 0)}</td>
                            <td className="py-2.5 pr-4">
                              <Badge className={`${statusColor[status] ?? ""} capitalize`}>{status}</Badge>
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
              <p className="text-sm text-muted-foreground py-8 text-center">No sales data yet.</p>
            ) : (
              <div className="space-y-3">
                {topProducts.map((product, i) => (
                  <div key={product.productId} className="flex items-center gap-3">
                    <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-semibold">{i + 1}</span>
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
              <p className="text-sm text-muted-foreground py-8 text-center">No seller data yet.</p>
            ) : (
              <div className="space-y-3">
                {topSellers.map((seller, i) => (
                  <div key={seller.sellerId} className="flex items-center gap-3">
                    <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-semibold">{i + 1}</span>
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
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Users & Products summary ──────────────────────────────────────── */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total Users</p>
            <p className="text-2xl font-bold mt-1">{users.totalUsers.toLocaleString()}</p>
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              <div className="flex justify-between"><span>Buyers</span><span>{users.totalBuyers.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Sellers</span><span>{users.totalSellers.toLocaleString()}</span></div>
              <div className="flex justify-between text-green-600 dark:text-green-400"><span>New this period</span><span>+{users.newUsersThisPeriod}</span></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Products</p>
            <p className="text-2xl font-bold mt-1">{products.total.toLocaleString()}</p>
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              <div className="flex justify-between"><span>Active</span><span>{products.active.toLocaleString()}</span></div>
              <div className="flex justify-between text-red-500"><span>Out of stock</span><span>{products.outOfStock}</span></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Revenue vs Prev. Period</p>
            <p className="text-2xl font-bold mt-1">{fmtCurrency(revenue.total)}</p>
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              <div className="flex justify-between"><span>Previous</span><span>{fmtCurrency(revenue.previousPeriod)}</span></div>
              <div className="flex justify-between">
                <span>Change</span>
                <span className={revenue.growthPercent === null ? "" : revenue.growthPercent >= 0 ? "text-green-600" : "text-red-500"}>
                  {revenue.growthPercent === null ? "—" : `${revenue.growthPercent >= 0 ? "+" : ""}${revenue.growthPercent.toFixed(1)}%`}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
