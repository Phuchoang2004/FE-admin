import { api, type ApiResponse } from "./client";

// ── Types ─────────────────────────────────────────────────────────────────────

export type DiscountType = "percentage" | "fixed_amount" | "free_shipping";

export type CouponDto = {
  couponId: number;
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number | null;
  usageLimit?: number | null;
  validFrom?: string | null;
  validUntil?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CouponCreatePayload = {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number | null;
  usageLimit?: number | null;
  validFrom?: string | null;
  validUntil?: string | null;
  isActive: boolean;
};

export type CouponUpdatePayload = Partial<CouponCreatePayload>;

export type PagedCoupons = {
  items: CouponDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const unwrap = <T>(res: { data: ApiResponse<T> }): T => {
  const d = res.data?.data;
  if (d === undefined || d === null) throw new Error(res.data?.message ?? "No data");
  return d;
};

// ── API ───────────────────────────────────────────────────────────────────────

export const getCoupons = async (
  pageNumber = 1,
  pageSize = 20,
): Promise<PagedCoupons> => {
  const res = await api.get<ApiResponse<PagedCoupons>>("/coupons", {
    params: { pageNumber, pageSize },
  });
  return unwrap(res);
};

export const createCoupon = async (payload: CouponCreatePayload): Promise<CouponDto> => {
  const res = await api.post<ApiResponse<CouponDto>>("/coupons", payload);
  return unwrap(res);
};

export const updateCoupon = async (
  id: number,
  payload: CouponUpdatePayload,
): Promise<CouponDto> => {
  const res = await api.put<ApiResponse<CouponDto>>(`/coupons/${id}`, payload);
  return unwrap(res);
};

export const deleteCoupon = async (id: number): Promise<void> => {
  await api.delete(`/coupons/${id}`);
};
