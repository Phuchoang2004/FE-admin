import { api, ApiResponse } from "./client";

export type User = {
  userId: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone?: string;
  createdAt: string;
  roles?: number[]; // Array of role enums
};

export type UserPayload = {
  email: string;
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  roles?: number[];
};

export type PaginatedUsersResponse = {
  items: User[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
};

export type UserPaginationParams = {
  pageNumber?: number;
  pageSize?: number;
};

const unwrapData = <T>(response: ApiResponse<T> | Record<string, any>): T | undefined => {
  return response?.data 
};

// The backend now returns role names as strings ("buyer"/"seller"/"admin").
// The admin UI works with numeric role values, so normalise both shapes.
const ROLE_INDEX_BY_NAME: Record<string, number> = { buyer: 0, seller: 1, admin: 2 };
const mapRoles = (roles: unknown): number[] => {
  if (!Array.isArray(roles)) return [];
  return roles
    .map((role) => {
      if (typeof role === "number") return role;
      if (typeof role === "string") {
        const trimmed = role.trim();
        if (trimmed === "") return NaN;
        const asNum = Number(trimmed);
        if (Number.isInteger(asNum)) return asNum;
        return ROLE_INDEX_BY_NAME[trimmed.toLowerCase()] ?? NaN;
      }
      return NaN;
    })
    .filter((role) => Number.isInteger(role));
};

const mapUser = (u: any): User => ({
  userId: u.userId ?? u.UserId ?? u.id ?? u.Id ?? 0,
  email: u.email ?? u.Email ?? "",
  username: u.username ?? u.Username ?? u.userName ?? u.UserName ?? "",
  firstName: u.firstName ?? u.FirstName ?? "",
  lastName: u.lastName ?? u.LastName ?? "",
  phone: u.phone ?? u.Phone,
  createdAt: u.createdAt ?? u.CreatedAt ?? u.created_at ?? "",
  roles: mapRoles(u.roles ?? u.Roles ?? (u.role !== undefined ? [u.role] : undefined)),
});

export const fetchUsers = async (params?: UserPaginationParams): Promise<PaginatedUsersResponse> => {
  const queryParams = new URLSearchParams();
  if (params?.pageNumber) queryParams.append("pageNumber", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("pageSize", params.pageSize.toString());
  
  const url = `/users${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
  const res = await api.get<any>(url);
  console.log("Raw API response:", res.data);
  
  const data = res.data;
  
  // Handle paginated response from API
  let items: any[] = [];
  let totalCount = 0;
  let pageNumber = params?.pageNumber ?? 1;
  let pageSize = params?.pageSize ?? 10;
  
  if (data?.data?.items && Array.isArray(data.data.items)) {
    // Response is wrapped in { data: { items: [...], totalCount: ... } }
    items = data.data.items;
    totalCount = data.data.totalCount ?? items.length;
    pageNumber = data.data.pageNumber ?? pageNumber;
    pageSize = data.data.pageSize ?? pageSize;
  } else if (Array.isArray(data)) {
    items = data;
    totalCount = data.length;
  } else if (data?.data && Array.isArray(data.data)) {
    items = data.data;
    totalCount = items.length;
  } else if (data?.items && Array.isArray(data.items)) {
    items = data.items;
    totalCount = data.totalCount ?? items.length;
    pageNumber = data.pageNumber ?? pageNumber;
    pageSize = data.pageSize ?? pageSize;
  } else if (data?.users && Array.isArray(data.users)) {
    items = data.users;
    totalCount = items.length;
  }
  
  console.log("Parsed items:", items, "Total:", totalCount);
  
  const mappedItems = items.map(mapUser);
  
  return {
    items: mappedItems,
    totalCount,
    pageNumber,
    pageSize,
    totalPages: Math.ceil(totalCount / pageSize),
  };
};

export const saveUser = async (id: number | undefined, payload: UserPayload) => {
  if (id) {
    const res = await api.put<ApiResponse<User>>(`/users/${id}`, payload);
    const data = unwrapData<User>(res.data);
    return data ? mapUser(data) : data;
  }
  const res = await api.post<ApiResponse<User>>("/users", payload);
  const data = unwrapData<User>(res.data);
  return data ? mapUser(data) : data;
};

export const deleteUser = async (id: number) => {
  await api.delete(`/users/${id}`);
};
