import { api, type ApiResponse } from "./client";

export type AddressType = "shipping" | "billing" | "both";

export interface AddressDto {
  addressId: number;
  type: AddressType;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt: string;
}

const unwrap = <T>(res: { data: ApiResponse<T> }): T => {
  const d = res.data?.data;
  if (d === undefined || d === null) throw new Error(res.data?.message ?? "No data");
  return d;
};

export const fetchMyAddresses = async (): Promise<AddressDto[]> => {
  const res = await api.get<ApiResponse<AddressDto[]>>("/addresses");
  return unwrap(res);
};

export interface AddressCreatePayload {
  type?: "house" | "company" | "other" | string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
  isDefaultShipping?: boolean;
  isDefaultBilling?: boolean;
}

export const createAddress = async (payload: AddressCreatePayload): Promise<AddressDto> => {
  const res = await api.post<ApiResponse<AddressDto>>("/addresses", payload);
  return unwrap(res);
};

export const deleteAddress = async (id: number): Promise<void> => {
  await api.delete(`/addresses/${id}`);
};
