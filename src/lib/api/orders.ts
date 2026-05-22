import { api, type ApiResponse } from "./client";

export type OrderSummaryDto = {
  orderId: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  totalItems: number;
  currency: string;
  createdAt: string;
};

export type OrderItemDto = {
  orderItemId: number;
  skuId: number;
  productName: string;
  sku: string;
  variantDescription?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  sellerId: number;
  sellerName?: string;
};

export type OrderDto = {
  orderId: number;
  orderNumber: string;
  userId: number;
  status: string;
  paymentStatus: string;
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  couponCode?: string;
  couponDiscount: number;
  totalAmount: number;
  currency: string;
  customerNotes?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDto[];
};

export type PagedOrders = {
  items: OrderSummaryDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
};

const unwrap = <T>(res: { data: ApiResponse<T> }): T => {
  const d = res.data?.data;
  if (d === undefined || d === null) throw new Error(res.data?.message ?? "No data returned");
  return d;
};

export const getAllOrders = async (pageNumber = 1, pageSize = 20): Promise<PagedOrders> => {
  const res = await api.get<ApiResponse<PagedOrders>>("/orders/admin", {
    params: { pageNumber, pageSize },
  });
  return unwrap(res);
};

export const getAdminOrder = async (orderId: number): Promise<OrderDto> => {
  const res = await api.get<ApiResponse<OrderDto>>(`/orders/admin/${orderId}`);
  return unwrap(res);
};
