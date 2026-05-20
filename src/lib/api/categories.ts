import { api, ApiResponse } from "./client";

export type Category = {
  categoryId: number;
  categoryName: string;
  slug: string;
  parentCategoryId?: number;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
  isCore: boolean;
  isActive: boolean;
  productCount: number;
  childCount: number;
};

export type CategoryPayload = {
  name?: string;
  parentCategoryId?: number;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
  isCore?: boolean;
  isActive?: boolean;
};

const unwrapData = <T>(response: ApiResponse<T> | Record<string, any>): T | undefined => {
  return (response as any)?.data ?? (response as any)?.Data;
};

const mapCategory = (category: any): Category => ({
  categoryId: category?.categoryId ?? category?.CategoryId ?? 0,
  categoryName: category?.categoryName ?? category?.CategoryName ?? "",
  slug: category?.slug ?? category?.Slug ?? "",
  parentCategoryId: category?.parentCategoryId ?? category?.ParentCategoryId,
  description: category?.description ?? category?.Description,
  imageUrl: category?.imageUrl ?? category?.ImageUrl,
  displayOrder: category?.displayOrder ?? category?.DisplayOrder,
  isCore: category?.isCore ?? category?.IsCore ?? false,
  isActive: category?.isActive ?? category?.IsActive ?? false,
  productCount: category?.productCount ?? category?.ProductCount ?? 0,
  childCount: category?.childCount ?? category?.ChildCount ?? 0,
});

const mapCategoryList = (data: any): Category[] => {
  const items = Array.isArray(data) ? data : data?.items ?? data?.Items ?? [];
  return Array.isArray(items) ? items.map(mapCategory) : [];
};

export const fetchCategories = async (): Promise<Category[]> => {
  const res = await api.get<ApiResponse<Category[]>>("/categories?pageNumber=1&pageSize=1000");
  return mapCategoryList(unwrapData(res.data));
};

export const fetchAllCategories = async (): Promise<Category[]> => {
  // Admin list — only active categories. Toggling a category's Active switch
  // off should remove it from the UI (the next refetch won't include it).
  const res = await api.get<ApiResponse<Category[]>>(
    "/categories?pageNumber=1&pageSize=1000",
  );
  return mapCategoryList(unwrapData(res.data));
};

export const fetchCategoryById = async (id: number): Promise<Category> => {
  const res = await api.get<ApiResponse<Category>>(`/categories/${id}`);
  const data = unwrapData<Category>(res.data);
  if (!data) throw new Error("Category not found");
  return mapCategory(data);
};

export const fetchCoreCategories = async (): Promise<Category[]> => {
  const res = await api.get<ApiResponse<Category[]>>("/categories/core?pageNumber=1&pageSize=1000");
  return mapCategoryList(unwrapData(res.data));
};

export const fetchCategoryBySlug = async (slug: string): Promise<Category> => {
  const res = await api.get<ApiResponse<Category>>(`/categories/slug/${encodeURIComponent(slug)}`);
  const data = unwrapData<Category>(res.data);
  if (!data) throw new Error("Category not found");
  return mapCategory(data);
};

export const fetchCategoryChildren = async (id: number): Promise<Category[]> => {
  const res = await api.get<ApiResponse<Category[]>>(`/categories/${id}/children`);
  return mapCategoryList(unwrapData(res.data));
};

export const saveCategory = async (id: number | undefined, payload: CategoryPayload): Promise<Category | undefined> => {
  if (id) {
    const res = await api.put<ApiResponse<Category>>(`/categories/${id}`, payload);
    const data = unwrapData<Category>(res.data);
    return data ? mapCategory(data) : data;
  }

  const res = await api.post<ApiResponse<Category>>("/categories", payload);
  const data = unwrapData<Category>(res.data);
  return data ? mapCategory(data) : data;
};

export const deleteCategory = async (id: number): Promise<void> => {
  await api.delete(`/categories/${id}`);
};
