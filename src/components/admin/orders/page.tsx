import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, TrendingUp, DollarSign, Clock, Package, Search, Filter, Eye, Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Badge } from "../../ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../../ui/dialog";
import { Separator } from "../../ui/separator";
import { getAllOrders, getAdminOrder, type OrderSummaryDto, type OrderDto } from "../../../lib/api/orders";

const fmtVND = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Math.round(n));

const RESERVED_VARIANT_KEYS = new Set([
  "sellerSku", "SellerSku", "sellerSKU",
  "parentSku", "ParentSku", "parentProductId",
  "sku", "Sku",
]);

function formatVariantDescription(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const pairs = Object.entries(parsed)
      .filter(([k, v]) => !RESERVED_VARIANT_KEYS.has(k) && typeof v !== "object")
      .filter(([k, v]) => k.trim().length > 0 || (v != null && String(v).length > 0))
      .map(([k, v]) => {
        const val = v == null ? "" : String(v);
        if (k && val) return `${k}: ${val}`;
        return k || val;
      });
    return pairs.length > 0 ? pairs.join(" · ") : null;
  } catch {
    const trimmed = raw.trim();
    if (trimmed === "" || trimmed === "{}" || trimmed === "null") return null;
    return trimmed;
  }
}

const STATUS_COLORS: Record<string, string> = {
  created: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
  confirmed: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  processing: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  shipped: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  delivered: "bg-green-500/10 text-green-700 dark:text-green-400",
  cancelled: "bg-red-500/10 text-red-700 dark:text-red-400",
};

// Payment status pill — Paid = green, Unpaid = yellow. Inline padding so the
// text always has side space (like the order status badge).
const PAYMENT_PILL: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: "Unpaid", bg: "#fef9c3", fg: "#a16207" },
  processing: { label: "Processing", bg: "#dbeafe", fg: "#1d4ed8" },
  completed: { label: "Paid", bg: "#dcfce7", fg: "#15803d" },
  failed: { label: "Payment Failed", bg: "#fee2e2", fg: "#b91c1c" },
  refunded: { label: "Refunded", bg: "#f3e8ff", fg: "#7e22ce" },
};

function PaymentPill({ status }: { status: string }) {
  const cfg = PAYMENT_PILL[status] ?? { label: status, bg: "#e5e7eb", fg: "#4b5563" };
  return (
    <span
      className="inline-flex items-center rounded-md text-xs font-medium"
      style={{ padding: "0.25rem 0.625rem", backgroundColor: cfg.bg, color: cfg.fg }}
    >
      {cfg.label}
    </span>
  );
}

function OrderDetailDialog({ orderId }: { orderId: number }) {
  const { data: order, isLoading } = useQuery<OrderDto>({
    queryKey: ["admin-order", orderId],
    queryFn: () => getAdminOrder(orderId),
  });

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>Order Details</DialogTitle></DialogHeader>
      {isLoading ? (
        <div className="py-8 text-center"><Loader2 className="size-6 animate-spin mx-auto text-muted-foreground" /></div>
      ) : order ? (
        <div className="space-y-4">
          <div className="space-y-3 text-sm">
            <div className="min-w-0">
              <p className="text-muted-foreground">Order Number</p>
              <p className="font-mono font-medium break-all">{order.orderNumber}</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div><p className="text-muted-foreground">Date</p><p>{new Date(order.createdAt).toLocaleDateString()}</p></div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <div className="flex flex-col items-start gap-1">
                  <Badge className={STATUS_COLORS[order.status] ?? ""}>{order.status}</Badge>
                  <PaymentPill status={order.paymentStatus} />
                </div>
              </div>
              <div><p className="text-muted-foreground">User ID</p><p>#{order.userId}</p></div>
            </div>
          </div>
          <Separator />
          <div className="space-y-3">
            <p className="text-sm font-medium">Items</p>
            {order.items.map((item) => {
              const variantLabel = formatVariantDescription(item.variantDescription);
              return (
              <div key={item.orderItemId} className="flex justify-between text-sm">
                <div>
                  <p>{item.productName}</p>
                  {variantLabel && <p className="text-xs text-muted-foreground">{variantLabel}</p>}
                  <p className="text-xs text-muted-foreground">SKU: {item.sku} · Qty: {item.quantity} · Seller: {item.sellerName ?? `#${item.sellerId}`}</p>
                </div>
                <p className="text-primary">{fmtVND(item.subtotal)}</p>
              </div>
              );
            })}
          </div>
          <Separator />
          <div className="text-sm space-y-1">
            <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{fmtVND(order.subtotal)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Shipping</span><span>{fmtVND(order.shippingFee)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Tax</span><span>{fmtVND(order.taxAmount)}</span></div>
            {order.couponDiscount > 0 && <div className="flex justify-between text-green-600"><span>Discount ({order.couponCode})</span><span>-{fmtVND(order.couponDiscount)}</span></div>}
            <div className="flex justify-between font-medium pt-1"><span>Total</span><span className="text-primary">{fmtVND(order.totalAmount)}</span></div>
          </div>
          {order.customerNotes && <p className="text-xs text-muted-foreground border-t pt-3">Notes: {order.customerNotes}</p>}
        </div>
      ) : null}
    </DialogContent>
  );
}

export function OrdersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-orders", page],
    queryFn: () => getAllOrders(page, 20),
  });

  const orders: OrderSummaryDto[] = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.ceil(totalCount / 20);

  const filtered = orders.filter((o) => {
    const matchSearch = o.orderNumber.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalRevenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.totalAmount, 0);
  const newCount = orders.filter((o) => o.status === "created").length;
  const inProgressCount = orders.filter((o) =>
    o.status === "confirmed" || o.status === "processing" || o.status === "shipped",
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-2">
        <AlertCircle className="size-8 text-destructive" />
        <p className="text-muted-foreground">Failed to load orders.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2>Order Monitoring</h2><p className="text-muted-foreground">Platform-wide order overview</p></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Total Orders</p><p className="text-2xl mt-1">{totalCount}</p></div><div className="size-12 rounded-full bg-primary/10 flex items-center justify-center"><ShoppingCart className="size-6 text-primary" /></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Revenue (page)</p><p className="text-2xl mt-1">{Math.round(totalRevenue).toLocaleString("vi-VN")} ₫</p></div><div className="size-12 rounded-full bg-green-500/10 flex items-center justify-center"><DollarSign className="size-6 text-green-600" /></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">New / In Progress</p><p className="text-2xl mt-1">{newCount + inProgressCount}</p></div><div className="size-12 rounded-full bg-yellow-500/10 flex items-center justify-center"><Clock className="size-6 text-yellow-600" /></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Delivered</p><p className="text-2xl mt-1">{deliveredCount}</p></div><div className="size-12 rounded-full bg-blue-500/10 flex items-center justify-center"><TrendingUp className="size-6 text-blue-600" /></div></div></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input placeholder="Search by order number..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full lg:w-[180px]"><Filter className="size-4 mr-2" /><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="created">New (awaiting payment)</SelectItem>
                <SelectItem value="confirmed">In Progress</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>All Orders</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order Number</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No orders found.</TableCell></TableRow>
                ) : filtered.map((order) => (
                  <TableRow key={order.orderId}>
                    <TableCell className="font-mono text-sm">{order.orderNumber}</TableCell>
                    <TableCell><div className="flex items-center gap-1"><Package className="size-4 text-muted-foreground" /><span>{order.totalItems}</span></div></TableCell>
                    <TableCell className="font-medium">{fmtVND(order.totalAmount)}</TableCell>
                    <TableCell><Badge className={STATUS_COLORS[order.status] ?? ""}>{order.status}</Badge></TableCell>
                    <TableCell><PaymentPill status={order.paymentStatus} /></TableCell>
                    <TableCell className="text-muted-foreground text-sm">{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedOrderId(order.orderId)}>
                            <Eye className="size-4" />
                          </Button>
                        </DialogTrigger>
                        {selectedOrderId === order.orderId && <OrderDetailDialog orderId={order.orderId} />}
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {orders.length > 0 && (
            <div className="flex justify-center items-center gap-2 mt-4 text-sm text-muted-foreground">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span>Page</span>
              <Input
                type="number"
                min={1}
                max={Math.max(totalPages, 1)}
                key={page}
                defaultValue={page}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  const v = Math.trunc(Number((e.target as HTMLInputElement).value));
                  if (Number.isFinite(v) && v >= 1) setPage(Math.min(v, Math.max(totalPages, 1)));
                }}
                className="h-8 w-16 text-center"
              />
              <span>of {Math.max(totalPages, 1)} · {totalCount} order{totalCount === 1 ? "" : "s"}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
