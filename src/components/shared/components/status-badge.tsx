import { Badge } from "../../ui/badge";

type StatusType = "success" | "warning" | "error" | "info" | "default";

interface StatusBadgeProps {
  status: string;
  type?: StatusType;
}

const statusConfig: Record<string, { type: StatusType; label: string }> = {
  created: { type: "info", label: "Created" },
  paid: { type: "success", label: "Paid" },
  processing: { type: "info", label: "Processing" },
  shipped: { type: "warning", label: "Shipped" },
  delivered: { type: "success", label: "Delivered" },
  cancelled: { type: "error", label: "Cancelled" },
  pending: { type: "warning", label: "Pending" },
  approved: { type: "success", label: "Approved" },
  rejected: { type: "error", label: "Rejected" },
  active: { type: "success", label: "Active" },
  inactive: { type: "default", label: "Inactive" },
  suspended: { type: "error", label: "Suspended" },
  "low-stock": { type: "warning", label: "Low Stock" },
  "out-of-stock": { type: "error", label: "Out of Stock" },
  "in-stock": { type: "success", label: "In Stock" },
};

export function StatusBadge({ status, type }: StatusBadgeProps) {
  const config = statusConfig[status.toLowerCase()] || {
    type: type || "default",
    label: status,
  };

  const colorMap: Record<StatusType, string> = {
    success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 hover:bg-green-100",
    warning: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 hover:bg-yellow-100",
    error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 hover:bg-red-100",
    info: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-100",
    default: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-100",
  };

  return (
    <Badge className={colorMap[config.type]}>
      {config.label}
    </Badge>
  );
}
