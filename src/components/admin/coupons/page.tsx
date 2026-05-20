import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Search, Edit2, Trash2, Loader2, Tag, AlertCircle, CheckCircle2, XCircle,
  Percent, Truck, Gift, TicketPercent,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Badge } from "../../ui/badge";
import { Switch } from "../../ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog";
import {
  getCoupons, createCoupon, updateCoupon, deleteCoupon,
  type CouponDto, type CouponCreatePayload, type DiscountType,
} from "../../../lib/api/coupons";
import { toast } from "sonner";

// ── Helpers ───────────────────────────────────────────────────────────────────

const DISCOUNT_LABELS: Record<DiscountType, string> = {
  percentage: "Percentage (%)",
  fixed_amount: "Fixed Amount (₫)",
  free_shipping: "Free Shipping",
};

const fmtDiscount = (type: DiscountType, value: number) => {
  if (type === "percentage") return `${value}%`;
  if (type === "fixed_amount") return `${value.toLocaleString("vi-VN")} ₫`;
  return "Free Shipping";
};

const discountIcon = (type: DiscountType) => {
  if (type === "percentage")    return <Percent className="size-3.5" />;
  if (type === "fixed_amount")  return <Tag className="size-3.5" />;
  return <Truck className="size-3.5" />;
};

const discountColor = (type: DiscountType) => {
  if (type === "percentage")    return "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20";
  if (type === "fixed_amount")  return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20";
  return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
};

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

type CouponStatus = "active" | "inactive" | "scheduled" | "expired";

/**
 * Resolves the coupon's display status.
 *
 * The admin `isActive` flag is the primary signal — if it's off, the coupon is
 * simply "Inactive" regardless of dates. Only when it's on do we look at the
 * validity window: a not-yet-started coupon is "Scheduled" and a finished one
 * is "Expired". `validUntil` is treated as inclusive of the whole final day.
 */
const getCouponStatus = (c: CouponDto): CouponStatus => {
  if (!c.isActive) return "inactive";
  const now = new Date();
  if (c.validFrom) {
    const start = new Date(c.validFrom);
    if (!Number.isNaN(start.getTime()) && start > now) return "scheduled";
  }
  if (c.validUntil) {
    const end = new Date(c.validUntil);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      if (end < now) return "expired";
    }
  }
  return "active";
};

// ── Empty form ────────────────────────────────────────────────────────────────

const emptyForm = (): CouponCreatePayload => ({
  code: "",
  description: "",
  discountType: "percentage",
  discountValue: 10,
  minOrderAmount: null,
  usageLimit: null,
  validFrom: null,
  validUntil: null,
  isActive: true,
});

// ── Coupon Form Dialog ────────────────────────────────────────────────────────

function CouponFormDialog({
  initial,
  onClose,
}: {
  initial?: CouponDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(initial);
  const [form, setForm] = useState<CouponCreatePayload>(
    initial
      ? {
          code: initial.code,
          description: initial.description ?? "",
          discountType: initial.discountType,
          discountValue: initial.discountValue,
          minOrderAmount: initial.minOrderAmount ?? null,
          usageLimit: initial.usageLimit ?? null,
          validFrom: initial.validFrom ? initial.validFrom.slice(0, 10) : null,
          validUntil: initial.validUntil ? initial.validUntil.slice(0, 10) : null,
          isActive: initial.isActive,
        }
      : emptyForm(),
  );

  const mutation = useMutation({
    mutationFn: () =>
      isEdit
        ? updateCoupon(initial!.couponId, form)
        : createCoupon(form),
    onSuccess: () => {
      toast.success(isEdit ? "Coupon updated" : "Coupon created");
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      onClose();
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message ?? "Failed to save coupon"),
  });

  const set = <K extends keyof CouponCreatePayload>(k: K, v: CouponCreatePayload[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = () => {
    if (!form.code.trim()) { toast.error("Code is required"); return; }
    if (form.discountType !== "free_shipping" && form.discountValue <= 0) {
      toast.error("Discount value must be > 0"); return;
    }
    if (form.discountType === "percentage" && form.discountValue > 100) {
      toast.error("Percentage cannot exceed 100"); return;
    }
    mutation.mutate();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Coupon" : "Create Coupon"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Code */}
          <div className="space-y-1.5">
            <Label htmlFor="code">Code <span className="text-destructive">*</span></Label>
            <Input
              id="code"
              placeholder="e.g. SUMMER20"
              value={form.code}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
              className="font-mono uppercase"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="desc">Description</Label>
            <Input
              id="desc"
              placeholder="Short description for reference"
              value={form.description ?? ""}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>

          {/* Type + Value */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Discount Type <span className="text-destructive">*</span></Label>
              <Select
                value={form.discountType}
                onValueChange={(v) => set("discountType", v as DiscountType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(DISCOUNT_LABELS) as DiscountType[]).map((t) => (
                    <SelectItem key={t} value={t}>{DISCOUNT_LABELS[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="val">
                {form.discountType === "percentage" ? "Percentage (%)" :
                 form.discountType === "fixed_amount" ? "Amount (₫)" : "Value"}
              </Label>
              <Input
                id="val"
                type="number"
                min={0}
                max={form.discountType === "percentage" ? 100 : undefined}
                value={form.discountType === "free_shipping" ? 0 : form.discountValue}
                disabled={form.discountType === "free_shipping"}
                onChange={(e) => set("discountValue", Number(e.target.value))}
              />
            </div>
          </div>

          {/* Min order + Usage limit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="min">Min. Order (₫)</Label>
              <Input
                id="min"
                type="number"
                min={0}
                placeholder="No minimum"
                value={form.minOrderAmount ?? ""}
                onChange={(e) =>
                  set("minOrderAmount", e.target.value === "" ? null : Number(e.target.value))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="limit">Usage Limit</Label>
              <Input
                id="limit"
                type="number"
                min={1}
                placeholder="Unlimited"
                value={form.usageLimit ?? ""}
                onChange={(e) =>
                  set("usageLimit", e.target.value === "" ? null : Number(e.target.value))
                }
              />
            </div>
          </div>

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="vf">Valid From</Label>
              <Input
                id="vf"
                type="date"
                value={form.validFrom ?? ""}
                onChange={(e) => set("validFrom", e.target.value || null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vu">Valid Until</Label>
              <Input
                id="vu"
                type="date"
                value={form.validUntil ?? ""}
                onChange={(e) => set("validUntil", e.target.value || null)}
              />
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between rounded-md border px-3 py-2.5">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-xs text-muted-foreground">Buyers can apply this coupon</p>
            </div>
            <Switch
              checked={form.isActive}
              onCheckedChange={(v) => set("isActive", v)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="size-4 mr-2 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Coupon"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Delete Confirm Dialog ─────────────────────────────────────────────────────

function DeleteConfirmDialog({ coupon, onClose }: { coupon: CouponDto; onClose: () => void }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => deleteCoupon(coupon.couponId),
    onSuccess: () => {
      toast.success("Coupon deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      onClose();
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message ?? "Failed to delete coupon"),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete Coupon</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Are you sure you want to delete coupon{" "}
          <span className="font-mono font-semibold text-foreground">{coupon.code}</span>?
          This cannot be undone.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
          <Button variant="destructive" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="size-4 mr-2 animate-spin" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function CouponsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editCoupon, setEditCoupon] = useState<CouponDto | null>(null);
  const [deletingCoupon, setDeletingCoupon] = useState<CouponDto | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-coupons", page],
    queryFn: () => getCoupons(page, 20),
    staleTime: 60_000,
  });

  const coupons = data?.items ?? [];
  const filtered = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      (c.description ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  const activeCount   = coupons.filter((c) => getCouponStatus(c) === "active").length;
  const expiredCount  = coupons.filter((c) => getCouponStatus(c) === "expired").length;
  const inactiveCount = coupons.filter((c) => {
    const s = getCouponStatus(c);
    return s === "inactive" || s === "scheduled";
  }).length;

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Coupons</h2>
          <p className="text-muted-foreground">Create and manage discount codes</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="size-4 mr-2" />
          New Coupon
        </Button>
      </div>

      {/* ── KPI cards (matches order-page style: circular tinted icon on the right) ── */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Coupons", value: data?.totalCount ?? 0,           Icon: TicketPercent, iconBg: "bg-primary/10",       iconColor: "text-primary" },
          { label: "Active",        value: activeCount,                     Icon: CheckCircle2,  iconBg: "bg-green-500/10",     iconColor: "text-green-600" },
          { label: "Inactive",      value: Math.max(0, inactiveCount),      Icon: AlertCircle,   iconBg: "bg-yellow-500/10",    iconColor: "text-yellow-600" },
          { label: "Expired",       value: expiredCount,                    Icon: XCircle,       iconBg: "bg-red-500/10",       iconColor: "text-red-600" },
        ].map(({ label, value, Icon, iconBg, iconColor }) => (
          <Card key={label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-2xl mt-1">{value}</p>
                </div>
                <div className={`size-12 rounded-full ${iconBg} flex items-center justify-center`}>
                  <Icon className={`size-6 ${iconColor}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Search card ───────────────────────────────────────────────── */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search code or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search coupons"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Table card ────────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle>All Coupons</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {data ? `${filtered.length} of ${data.totalCount} coupons` : "Loading…"}
          </p>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
              <Loader2 className="size-6 animate-spin opacity-60" />
              <p className="text-sm">Loading coupons…</p>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-2 py-16">
              <AlertCircle className="size-8 text-rose-600" />
              <p className="text-sm font-medium text-rose-600">Failed to load coupons</p>
              <p className="text-xs text-muted-foreground">Please refresh and try again.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center px-6">
              <Gift className="size-10 text-muted-foreground/40" />
              <div>
                <p className="font-medium text-sm">{search ? "No coupons match your search" : "No coupons yet"}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {search ? "Try a different code or clear the filter." : "Create your first discount code to get started."}
                </p>
              </div>
              {!search && (
                <Button onClick={() => setShowCreate(true)} variant="outline" size="sm" className="mt-1">
                  <Plus className="size-4 mr-2" />
                  Create Coupon
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-semibold">Code</TableHead>
                    <TableHead className="font-semibold">Discount</TableHead>
                    <TableHead className="font-semibold">Min. Order</TableHead>
                    <TableHead className="font-semibold">Usage</TableHead>
                    <TableHead className="font-semibold">Validity</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="text-right font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((coupon) => {
                    const status = getCouponStatus(coupon);
                    return (
                      <TableRow key={coupon.couponId} className="hover:bg-muted/40 transition-colors">
                        <TableCell>
                          <div>
                            <p className="font-mono font-semibold tracking-wider text-sm">{coupon.code}</p>
                            {coupon.description && (
                              <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[240px]" title={coupon.description}>
                                {coupon.description}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`gap-1 font-medium ${discountColor(coupon.discountType)}`}>
                            {discountIcon(coupon.discountType)}
                            {fmtDiscount(coupon.discountType, coupon.discountValue)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm tabular-nums">
                          {coupon.minOrderAmount
                            ? <span className="font-medium">{coupon.minOrderAmount.toLocaleString("vi-VN")} ₫</span>
                            : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-sm">
                          {coupon.usageLimit
                            ? <span className="font-medium tabular-nums">{coupon.usageLimit}</span>
                            : <span className="text-muted-foreground">Unlimited</span>}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {fmtDate(coupon.validFrom)} → {fmtDate(coupon.validUntil)}
                        </TableCell>
                        <TableCell>
                          {status === "active" ? (
                            <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 border font-medium">
                              <span className="size-1.5 rounded-full bg-emerald-500 mr-1.5" />
                              Active
                            </Badge>
                          ) : status === "scheduled" ? (
                            <Badge variant="outline" className="text-blue-600 dark:text-blue-400 border-blue-500/20 bg-blue-500/5 font-medium">
                              Scheduled
                            </Badge>
                          ) : status === "expired" ? (
                            <Badge variant="outline" className="text-rose-600 dark:text-rose-400 border-rose-500/20 bg-rose-500/5 font-medium">
                              Expired
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground font-medium">
                              Inactive
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditCoupon(coupon)}
                              aria-label={`Edit ${coupon.code}`}
                              title="Edit coupon"
                            >
                              <Edit2 className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              onClick={() => setDeletingCoupon(coupon)}
                              aria-label={`Delete ${coupon.code}`}
                              title="Delete coupon"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-muted-foreground">
              <span>Page <span className="font-medium text-foreground">{page}</span> of {data.totalPages}</span>
              <div className="flex gap-2">
                <Button
                  variant="outline" size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >Previous</Button>
                <Button
                  variant="outline" size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      {showCreate && <CouponFormDialog onClose={() => setShowCreate(false)} />}
      {editCoupon && <CouponFormDialog initial={editCoupon} onClose={() => setEditCoupon(null)} />}
      {deletingCoupon && <DeleteConfirmDialog coupon={deletingCoupon} onClose={() => setDeletingCoupon(null)} />}
    </div>
  );
}
