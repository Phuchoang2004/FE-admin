import { api, ApiResponse, getUploadUrl } from "./client";

export type ProductImage = {
  imageId?: number;
  imageUrl: string;
  thumbnailUrl?: string;
  altText: string;
  displayOrder: number;
  isPrimary: boolean;
};

export type ProductSku = {
  skuId?: number;
  productId?: number;
  productName?: string;
  sku: string;
  sellerSku?: string;
  variantAttributes: string;
  price: number;
  costPrice?: number;
  compareAtPrice?: number;
  isActive: boolean;
  isDefault: boolean;
  weightKg?: number;
  dimensionsCm?: string;
  stock: number;
  images?: ProductImage[];
};

export type ProductSkuUpdatePayload = {
  variantAttributes?: string;
  price?: number;
  costPrice?: number;
  compareAtPrice?: number;
  stock?: number;
  isActive?: boolean;
  isDefault?: boolean;
  weightKg?: number;
  dimensionsCm?: string;
  imageUrl?: string;
  images?: ProductImagePayload[];
};

export type Product = {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  brand?: string;
  sku?: string;
  isDefault: boolean;
  variantCount?: number;
  price: number;
  compareAtPrice?: number;
  stock: number;
  inStock?: boolean;
  imageUrl?: string;
  thumbnailUrl?: string;
  images?: ProductImage[];
  weightKg?: number;
  dimensionsCm?: string;
  status?: string;
  isSuspended?: boolean;
  viewCount?: number;
  categoryId: number;
  categoryIds?: number[];
  categoryNames?: string[];
  primaryCategoryName?: string;
  categoryName?: string;
  sellerId: number;
  sellerName?: string;
  createdAt?: string;
  updatedAt?: string;
  skus?: ProductSku[];
};

export type PaginatedResponse<T> = {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
};

export type PaginationParams = {
  pageNumber?: number;
  pageSize?: number;
};

export type ProductQueryParams = PaginationParams & {
  sortBy?: string;
  desc?: boolean;
  minPrice?: number;
  maxPrice?: number;
  categoryId?: number;
  brand?: string;
  search?: string;
  status?: string;
  inStock?: boolean;
  primaryOnly?: boolean;
  includeSuspended?: boolean;
};

export type ProductImagePayload = {
  id?: number;
  imageUrl?: string;
  thumbnailUrl?: string;
  altText?: string;
  displayOrder?: number;
  isPrimary?: boolean;
  isDeleted?: boolean;
};

export type ProductCreatePayload = {
  name: string;
  description?: string;
  price: number;
  stock: number;
  categoryIds: number[];
  imageUrl?: string;
  images?: ProductImagePayload[];
  brand?: string;
  weightKg?: number;
  dimensionsCm?: string;
};

export type ProductUpdatePayload = {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  categoryIds?: number[];
  imageUrl?: string;
  images?: ProductImagePayload[];
  brand?: string;
  weightKg?: number;
  dimensionsCm?: string;
  status?: string;
  slug?: string;
};

const unwrapData = <T>(response: ApiResponse<T> | Record<string, any>): T | undefined => {
  return (response as any)?.data ?? (response as any)?.Data;
};

const buildQueryString = (params?: Record<string, unknown>): string => {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    query.append(key, String(value));
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
};

const extractItems = (data: any): any[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.Items)) return data.Items;
  return [];
};

const mapProductImages = (images: unknown): ProductImage[] => {
  if (!Array.isArray(images)) return [];
  return images.map((img: any) => ({
    imageId: img?.imageId ?? img?.ImageId ?? img?.id ?? img?.Id,
    imageUrl: getUploadUrl(img?.imageUrl ?? img?.ImageUrl ?? ""),
    thumbnailUrl: img?.thumbnailUrl ?? img?.ThumbnailUrl ? getUploadUrl(img?.thumbnailUrl ?? img?.ThumbnailUrl) : undefined,
    altText: img?.altText ?? img?.AltText ?? "",
    displayOrder: img?.displayOrder ?? img?.DisplayOrder ?? 0,
    isPrimary: img?.isPrimary ?? img?.IsPrimary ?? false,
  }));
};

const parseSellerSku = (variantAttributes: unknown): string | undefined => {
  if (typeof variantAttributes !== "string" || variantAttributes.trim().length === 0) return undefined;
  try {
    const parsed = JSON.parse(variantAttributes);
    const sellerSku =
      parsed?.sellerSku ??
      parsed?.SellerSku ??
      parsed?.sellerSKU ??
      parsed?.SELLER_SKU;
    if (typeof sellerSku === "string" && sellerSku.trim().length > 0) {
      return sellerSku.trim().toUpperCase();
    }
  } catch {
    return undefined;
  }
  return undefined;
};

const mapProductSku = (sku: any): ProductSku => ({
  skuId: sku?.skuId ?? sku?.SkuId,
  productId: sku?.productId ?? sku?.ProductId,
  productName: sku?.productName ?? sku?.ProductName,
  sku: sku?.sku ?? sku?.Sku ?? "",
  sellerSku: parseSellerSku(sku?.variantAttributes ?? sku?.VariantAttributes),
  variantAttributes: sku?.variantAttributes ?? sku?.VariantAttributes ?? "{}",
  price: Number(sku?.price ?? sku?.Price ?? 0),
  costPrice: sku?.costPrice ?? sku?.CostPrice,
  compareAtPrice: sku?.compareAtPrice ?? sku?.CompareAtPrice,
  isActive: sku?.isActive ?? sku?.IsActive ?? true,
  isDefault: sku?.isDefault ?? sku?.IsDefault ?? false,
  weightKg: sku?.weightKg ?? sku?.WeightKg,
  dimensionsCm: sku?.dimensionsCm ?? sku?.DimensionsCm,
  stock: Number(sku?.stock ?? sku?.Stock ?? 0),
  images: mapProductImages(sku?.images ?? sku?.Images),
});

const mapProduct = (product: any): Product => {
  const images = mapProductImages(product?.images ?? product?.Images);
  const thumbnailUrlRaw = product?.thumbnailUrl ?? product?.ThumbnailUrl;
  const imageUrl =
    product?.imageUrl ??
    product?.ImageUrl ??
    thumbnailUrlRaw ??
    images.find((image) => image.isPrimary)?.imageUrl ??
    images[0]?.imageUrl;
  const rawStock = product?.stock ?? product?.Stock;
  const inStock = product?.inStock ?? product?.InStock;
  const stock =
    typeof rawStock === "number"
      ? rawStock
      : typeof rawStock === "string"
      ? Number(rawStock)
      : inStock === false
      ? 0
      : inStock === true
      ? 1
      : 0;

  const rawCategoryIds = product?.categoryIds ?? product?.CategoryIds;
  const categoryId = product?.categoryId ?? product?.CategoryId ?? (Array.isArray(rawCategoryIds) ? rawCategoryIds[0] : 0) ?? 0;
  const rawCategoryNames = product?.categoryNames ?? product?.CategoryNames;
  const primaryCategoryName = product?.primaryCategoryName ?? product?.PrimaryCategoryName;

  return {
    id: product?.id ?? product?.Id ?? 0,
    name: product?.name ?? product?.Name ?? "",
    slug: product?.slug ?? product?.Slug,
    description: product?.description ?? product?.Description,
    brand: product?.brand ?? product?.Brand,
    sku: product?.sku ?? product?.Sku,
    isDefault: product?.isDefault ?? product?.IsDefault ?? true,
    variantCount: product?.variantCount ?? product?.VariantCount ?? 0,
    price: Number(product?.price ?? product?.Price ?? 0),
    compareAtPrice: product?.compareAtPrice ?? product?.CompareAtPrice,
    stock: Number.isFinite(stock) ? stock : 0,
    inStock: typeof inStock === "boolean" ? inStock : stock > 0,
    imageUrl: imageUrl ? getUploadUrl(imageUrl) : undefined,
    thumbnailUrl: thumbnailUrlRaw ? getUploadUrl(thumbnailUrlRaw) : undefined,
    images,
    weightKg: product?.weightKg ?? product?.WeightKg,
    dimensionsCm: product?.dimensionsCm ?? product?.DimensionsCm,
    status: (product?.status ?? product?.Status)?.toLowerCase(),
    isSuspended: product?.isSuspended ?? product?.IsSuspended ?? false,
    viewCount: product?.viewCount ?? product?.ViewCount ?? 0,
    categoryId,
    categoryIds: Array.isArray(rawCategoryIds) ? rawCategoryIds : categoryId ? [categoryId] : [],
    categoryNames: Array.isArray(rawCategoryNames) ? rawCategoryNames : undefined,
    primaryCategoryName,
    categoryName: product?.categoryName ?? product?.CategoryName ?? primaryCategoryName,
    sellerId: product?.sellerId ?? product?.SellerId ?? 0,
    sellerName: product?.sellerName ?? product?.SellerName,
    createdAt: product?.createdAt ?? product?.CreatedAt,
    updatedAt: product?.updatedAt ?? product?.UpdatedAt,
    skus: Array.isArray(product?.skus ?? product?.Skus)
      ? (product?.skus ?? product?.Skus).map(mapProductSku)
      : undefined,
  };
};

const buildProductCreatePayload = (payload: ProductCreatePayload) => ({
  name: payload.name,
  description: payload.description,
  categoryIds: payload.categoryIds,
  brand: payload.brand,
  weightKg: payload.weightKg,
  dimensionsCm: payload.dimensionsCm,
  defaultSkuPrice: payload.price,
  defaultSkuStock: payload.stock,
});

const buildProductUpdatePayload = (payload: ProductUpdatePayload) => ({
  name: payload.name,
  slug: payload.slug,
  description: payload.description,
  categoryIds: payload.categoryIds,
  brand: payload.brand,
  weightKg: payload.weightKg,
  dimensionsCm: payload.dimensionsCm,
  status: payload.status,
});

const buildSkuImages = (payload: { imageUrl?: string; images?: ProductImagePayload[] }): ProductImagePayload[] | undefined => {
  if (payload.images?.length) return payload.images;
  if (!payload.imageUrl) return undefined;
  return [
    {
      imageUrl: payload.imageUrl,
      altText: "",
      displayOrder: 1,
      isPrimary: true,
    },
  ];
};

const buildSkuUpdatePayload = (payload: ProductSkuUpdatePayload) => ({
  variantAttributes: payload.variantAttributes,
  price: payload.price,
  costPrice: payload.costPrice,
  compareAtPrice: payload.compareAtPrice,
  stock: payload.stock,
  isActive: payload.isActive,
  isDefault: payload.isDefault,
  weightKg: payload.weightKg,
  dimensionsCm: payload.dimensionsCm,
  images: buildSkuImages(payload),
});

const enrichProductsWithSkus = async (products: Product[]): Promise<Product[]> => {
  return Promise.all(
    products.map(async (product) => {
      if (!product.id) return product;
      try {
        const skus = await fetchProductSkusByProductId(product.id);
        const defaultSku = skus.find((sku) => sku.isDefault) ?? skus[0];
        if (!defaultSku) return product;
        const primaryImage = defaultSku.images?.find((image) => image.isPrimary) ?? defaultSku.images?.[0];
        return {
          ...product,
          sku: defaultSku.sellerSku || defaultSku.sku || product.sku,
          stock: defaultSku.stock,
          inStock: defaultSku.stock > 0,
          imageUrl: product.imageUrl ?? primaryImage?.imageUrl,
          images: defaultSku.images?.length ? defaultSku.images : product.images,
          weightKg: defaultSku.weightKg ?? product.weightKg,
          dimensionsCm: defaultSku.dimensionsCm ?? product.dimensionsCm,
        };
      } catch {
        return product;
      }
    }),
  );
};

// ==================== PUBLIC API ====================

export const fetchProducts = async (params?: ProductQueryParams): Promise<Product[]> => {
  // Admin list endpoint — returns ProductSummaryDto (incl. moderation status),
  // unlike the public /products endpoint which omits status.
  const res = await api.get<ApiResponse<any>>(`/products/admin${buildQueryString(params)}`);
  return extractItems(unwrapData(res.data)).map(mapProduct);
};

export const fetchPrimaryProducts = async (): Promise<Product[]> => {
  return fetchProducts({
    pageNumber: 1,
    pageSize: 100,
    inStock: true,
  });
};

export const fetchProductVariants = async (productId: number): Promise<ProductSku[]> => {
  return fetchProductSkusByProductId(productId);
};

export const fetchProductSkusByProductId = async (productId: number): Promise<ProductSku[]> => {
  const res = await api.get<ApiResponse<any>>(`/products/${productId}/skus?pageNumber=1&pageSize=100`);
  return extractItems(unwrapData(res.data)).map(mapProductSku);
};

export const fetchAdminProductSkusByProductId = async (productId: number): Promise<ProductSku[]> => {
  const res = await api.get<ApiResponse<any>>(`/products/admin/${productId}/skus?pageNumber=1&pageSize=100`);
  return extractItems(unwrapData(res.data)).map(mapProductSku);
};

export const fetchProductSkuById = async (skuId: number): Promise<ProductSku> => {
  const res = await api.get<ApiResponse<any>>(`/skus/${skuId}`);
  const sku = unwrapData(res.data);
  if (!sku) throw new Error("Product SKU not found");
  return mapProductSku(sku);
};

export const fetchProductById = async (id: number): Promise<Product> => {
  const res = await api.get<ApiResponse<any>>(`/products/${id}`);
  const p = unwrapData(res.data);
  if (!p) throw new Error("Product not found");
  return mapProduct(p);
};

// ==================== SELLER API ====================

export const fetchSellerProducts = async (params?: PaginationParams): Promise<PaginatedResponse<Product>> => {
  const res = await api.get<ApiResponse<any>>(`/products/seller${buildQueryString(params)}`);
  const data = unwrapData(res.data);
  const items = await enrichProductsWithSkus(extractItems(data).map(mapProduct));
  const totalCount = data?.totalCount ?? data?.TotalCount ?? items.length;
  const pageNumber = data?.pageNumber ?? data?.PageNumber ?? params?.pageNumber ?? 1;
  const pageSize = data?.pageSize ?? data?.PageSize ?? params?.pageSize ?? items.length ?? 1;
  const totalPages = data?.totalPages ?? data?.TotalPages ?? Math.max(1, Math.ceil(totalCount / Math.max(pageSize, 1)));

  return {
    items,
    totalCount,
    pageNumber,
    pageSize,
    totalPages,
  };
};

// Fetch all seller products (no pagination, for dropdowns)
export const fetchAllSellerProducts = async (): Promise<Product[]> => {
  const result = await fetchSellerProducts({ pageNumber: 1, pageSize: 1000 });
  return result.items;
};

export const createSellerProduct = async (payload: ProductCreatePayload): Promise<Product> => {
  const res = await api.post<ApiResponse<any>>("/products/seller", buildProductCreatePayload(payload));
  const p = unwrapData(res.data);
  if (!p) throw new Error(res.data.message || "Failed to create product");
  return mapProduct(p);
};

export const updateSellerProduct = async (id: number, payload: ProductUpdatePayload): Promise<Product> => {
  const res = await api.put<ApiResponse<any>>(`/products/seller/${id}`, buildProductUpdatePayload(payload));
  const p = unwrapData(res.data);
  if (!p) throw new Error(res.data.message || "Failed to update product");
  return mapProduct(p);
};

export const deleteSellerProduct = async (id: number): Promise<void> => {
  await api.delete(`/products/seller/${id}`);
};

// ==================== ADMIN API ====================

export const saveProduct = async (id: number | undefined, payload: ProductUpdatePayload): Promise<Product | undefined> => {
  if (!id) {
    throw new Error("Backend does not support admin product creation.");
  }
  const res = await api.put<ApiResponse<any>>(`/products/${id}`, buildProductUpdatePayload(payload));
  const data = unwrapData(res.data);
  return data ? mapProduct(data) : undefined;
};

export const updateProductStatus = async (id: number, status: "active" | "inactive"): Promise<void> => {
  await api.put(`/products/${id}`, { status });
};

export const deleteProduct = async (id: number): Promise<void> => {
  await api.delete(`/products/${id}`);
};

export const updateProductSku = async (skuId: number, payload: ProductSkuUpdatePayload): Promise<ProductSku> => {
  const res = await api.put<ApiResponse<any>>(`/skus/${skuId}`, buildSkuUpdatePayload(payload));
  const sku = unwrapData(res.data);
  if (!sku) throw new Error(res.data.message || "Failed to update SKU");
  return mapProductSku(sku);
};

export const deleteProductSku = async (skuId: number): Promise<void> => {
  await api.delete(`/skus/${skuId}`);
};
