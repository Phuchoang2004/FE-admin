import { Users, ShoppingBag, DollarSign, Package } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { StatusBadge } from "../../shared/components/status-badge";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const platformData = [
  { month: "Jan", users: 1200, orders: 3400, revenue: 125000 },
  { month: "Feb", users: 1450, orders: 4200, revenue: 156000 },
  { month: "Mar", users: 1780, orders: 5100, revenue: 198000 },
  { month: "Apr", users: 2100, orders: 6300, revenue: 235000 },
  { month: "May", users: 2450, orders: 7800, revenue: 287000 },
  { month: "Jun", users: 2890, orders: 9200, revenue: 342000 },
];

const categoryData = [
  { name: "Electronics", value: 35, color: "#3B82F6" },
  { name: "Fashion", value: 28, color: "#10b981" },
  { name: "Home", value: 18, color: "#f59e0b" },
  { name: "Sports", value: 12, color: "#8b5cf6" },
  { name: "Beauty", value: 7, color: "#ec4899" },
];

const recentActivity = [
  { user: "John Doe", action: "Created new order", time: "2 mins ago", status: "success" },
  { user: "Jane Smith", action: "Registered as seller", time: "15 mins ago", status: "info" },
  { user: "Bob Johnson", action: "Failed login attempt", time: "1 hour ago", status: "warning" },
  { user: "Alice Brown", action: "Product approved", time: "2 hours ago", status: "success" },
];

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2>Admin Dashboard</h2>
        <p className="text-muted-foreground">Platform-wide metrics and monitoring</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Users</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">12,458</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+18.2%</span> from last month
            </p>
            <div className="text-xs text-muted-foreground mt-2">
              Buyers: 10,234 | Sellers: 2,224
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Orders</CardTitle>
            <ShoppingBag className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">36,000</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+24.5%</span> from last month
            </p>
            <div className="text-xs text-muted-foreground mt-2">
              Pending: 234 | Completed: 35,102
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Platform Revenue</CardTitle>
            <DollarSign className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">$1.34M</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+32.1%</span> from last month
            </p>
            <div className="text-xs text-muted-foreground mt-2">
              Commission: $134K (10%)
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Products</CardTitle>
            <Package className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">8,945</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-blue-600">156</span> pending approval
            </p>
            <div className="text-xs text-muted-foreground mt-2">
              Active: 8,234 | Inactive: 711
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Platform Growth</CardTitle>
            <CardDescription>Users, orders, and revenue trends</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="users"
                  stroke="#3B82F6"
                  strokeWidth={2}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="orders"
                  stroke="#10b981"
                  strokeWidth={2}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#f59e0b"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
            <CardDescription>Product category distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & System Status */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest platform events</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <p>{activity.user}</p>
                    <p className="text-sm text-muted-foreground">{activity.action}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={activity.status} />
                    <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Health monitoring</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p>API Response Time</p>
                  <p className="text-sm text-muted-foreground">Average: 142ms</p>
                </div>
                <StatusBadge status="active" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p>Database Status</p>
                  <p className="text-sm text-muted-foreground">Connections: 45/100</p>
                </div>
                <StatusBadge status="active" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p>Queue Processing</p>
                  <p className="text-sm text-muted-foreground">Messages: 23 pending</p>
                </div>
                <StatusBadge status="pending" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p>Error Rate</p>
                  <p className="text-sm text-muted-foreground">0.02% (12 errors/hour)</p>
                </div>
                <StatusBadge status="active" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
