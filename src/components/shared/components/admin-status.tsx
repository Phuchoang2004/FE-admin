import { Tag } from "antd";
import type { CSSProperties } from "react";
import { Badge } from "../../ui/badge";
import { cn } from "../../ui/utils";

export type AdminStatusTone = "success" | "warning" | "error" | "info" | "neutral" | "purple";

type StatusEntry = {
  label: string;
  tone: AdminStatusTone;
};

const TONE_BADGE_CLASS: Record<AdminStatusTone, string> = {
  success: "bg-green-500/10 text-green-700 dark:text-green-400 border font-semibold",
  warning: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border font-semibold",
  error: "bg-red-500/10 text-red-700 dark:text-red-400 border font-semibold",
  info: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border font-semibold",
  neutral: "bg-gray-500/10 text-gray-700 dark:text-gray-400 border font-semibold",
  purple: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border font-semibold",
};

const TONE_ANT_STYLE: Record<AdminStatusTone, CSSProperties> = {
  success: {
    fontWeight: 600,
    color: "#15803d",
    background: "#dcfce7",
    border: "1px solid #86efac",
    margin: 0,
  },
  warning: {
    fontWeight: 600,
    color: "#b45309",
    background: "#fef3c7",
    border: "1px solid #fcd34d",
    margin: 0,
  },
  error: {
    fontWeight: 600,
    color: "#b91c1c",
    background: "#fee2e2",
    border: "1px solid #fca5a5",
    margin: 0,
  },
  info: {
    fontWeight: 600,
    color: "#1d4ed8",
    background: "#dbeafe",
    border: "1px solid #93c5fd",
    margin: 0,
  },
  neutral: {
    fontWeight: 600,
    color: "#475569",
    background: "#f1f5f9",
    border: "1px solid #cbd5e1",
    margin: 0,
  },
  purple: {
    fontWeight: 600,
    color: "#7e22ce",
    background: "#f3e8ff",
    border: "1px solid #d8b4fe",
    margin: 0,
  },
};

const STATUS_ENTRIES: Record<string, StatusEntry> = {
  active: { label: "Active", tone: "success" },
  approved: { label: "Approved", tone: "success" },
  inactive: { label: "Inactive", tone: "neutral" },
  "needs review": { label: "Needs Review", tone: "warning" },
  draft: { label: "Draft", tone: "warning" },
  archived: { label: "Archived", tone: "neutral" },
  suspended: { label: "Suspended", tone: "error" },
  created: { label: "Created", tone: "neutral" },
  confirmed: { label: "Confirmed", tone: "info" },
  processing: { label: "Processing", tone: "info" },
  shipped: { label: "Shipped", tone: "purple" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "error" },
  canceled: { label: "Cancelled", tone: "error" },
  failed: { label: "Failed", tone: "error" },
  pending: { label: "Pending", tone: "warning" },
  scheduled: { label: "Scheduled", tone: "info" },
  expired: { label: "Expired", tone: "error" },
  paid: { label: "Paid", tone: "success" },
  unpaid: { label: "Unpaid", tone: "warning" },
  completed: { label: "Paid", tone: "success" },
  refunded: { label: "Refunded", tone: "purple" },
  rejected: { label: "Rejected", tone: "error" },
  information: { label: "Info", tone: "info" },
  warning: { label: "Warn", tone: "warning" },
  error: { label: "Error", tone: "error" },
  fatal: { label: "Fatal", tone: "error" },
  debug: { label: "Debug", tone: "neutral" },
  healthy: { label: "Healthy", tone: "success" },
  unhealthy: { label: "Unhealthy", tone: "error" },
  degraded: { label: "Degraded", tone: "warning" },
  idle: { label: "Idle", tone: "neutral" },
  buyer: { label: "Buyer", tone: "info" },
  seller: { label: "Seller", tone: "success" },
  admin: { label: "Admin", tone: "purple" },
  core: { label: "Core", tone: "info" },
  collection: { label: "Collection", tone: "purple" },
  root: { label: "Root", tone: "neutral" },
  "pending review": { label: "Pending Review", tone: "warning" },
  "in-stock": { label: "In Stock", tone: "success" },
  "low-stock": { label: "Low Stock", tone: "warning" },
  "out-of-stock": { label: "Out of Stock", tone: "error" },
};

export function resolveAdminStatus(status: string, label?: string): StatusEntry & { key: string } {
  const key = (status ?? "").trim().toLowerCase().replace(/_/g, " ");
  const entry = STATUS_ENTRIES[key] ?? {
    label: label ?? (status ? status.replace(/_/g, " ") : "Unknown"),
    tone: "neutral" as AdminStatusTone,
  };
  return {
    key,
    label: label ?? entry.label,
    tone: entry.tone,
  };
}

type AdminStatusProps = {
  status: string;
  label?: string;
  className?: string;
};

export function getAdminStatusAntStyle(status: string, label?: string): CSSProperties {
  return TONE_ANT_STYLE[resolveAdminStatus(status, label).tone];
}

/** Shadcn badge for admin tables (orders, coupons, reports, …). */
export function AdminStatusBadge({ status, label, className }: AdminStatusProps) {
  const resolved = resolveAdminStatus(status, label);
  return (
    <Badge className={cn(TONE_BADGE_CLASS[resolved.tone], className)}>
      {resolved.label}
    </Badge>
  );
}

/** Ant Design tag for admin Ant tables (products moderation, …). */
export function AdminStatusTag({ status, label, className }: AdminStatusProps) {
  const resolved = resolveAdminStatus(status, label);
  return (
    <Tag className={className} style={TONE_ANT_STYLE[resolved.tone]}>
      {resolved.label}
    </Tag>
  );
}

/** @deprecated Use AdminStatusBadge — kept for existing imports. */
export function StatusBadge({ status, label }: AdminStatusProps) {
  return <AdminStatusBadge status={status} label={label} />;
}
