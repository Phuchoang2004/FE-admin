import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
  BranchesOutlined,
  TagsOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  Empty,
  Image,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Tooltip,
  Typography,
  theme,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { ImageWithFallback } from "../../shared/components/image-with-fallback";
import { AdminStatusTag } from "../../shared/components/admin-status";
import { toast } from "sonner";
import {
  deleteProductSku,
  fetchAdminProductSkusByProductId,
  fetchProductById,
  fetchProductSkusByProductId,
  fetchProducts,
  Product,
  ProductSku,
  updateProductSku,
  updateProductStatus,
  fetchAllCategories,
} from "../../../lib/api";

const fmtVND = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Math.round(n));

const { Title, Text } = Typography;

type ProductStatus = "active" | "inactive";
type ProductStatusFilter = ProductStatus | "all";
type ProductWithStatus = Product & { resolvedStatus: ProductStatus };
type StatusMutationInput = { productId: number; status: "active" | "inactive"; cascadeToVariants?: boolean };
type StatusMutationResult = { updatedProductIds: number[]; cascadeCount: number };

const isModerationStatus = (status?: string): status is ProductStatus => {
  const normalized = (status ?? "").toLowerCase();
  return normalized === "active" || normalized === "inactive";
};

const normalizeStatus = (status?: string): ProductStatus => {
  const normalized = (status ?? "inactive").toLowerCase();
  return normalized === "active" ? "active" : "inactive";
};

const MODERATION_STATUS_LABELS: Record<ProductStatus, string> = {
  inactive: "Needs Review",
  active: "Approved",
};

const STATUS_FILTER_OPTIONS: Array<{ value: ProductStatusFilter; label: string }> = [
  { value: "all", label: "All Statuses" },
  { value: "inactive", label: "Needs Review" },
  { value: "active", label: "Approved" },
];

const getStatusTag = (status: string | undefined) => (
  <AdminStatusTag status={normalizeStatus(status)} label={MODERATION_STATUS_LABELS[normalizeStatus(status)]} />
);

const parseVariantAttributes = (raw?: string): Record<string, unknown> => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const RESERVED_ATTR_KEYS = new Set([
  "sellerSku",
  "SellerSku",
  "sellerSKU",
  "SELLER_SKU",
  "parentProductId",
  "ParentProductId",
]);

const formatVariantLabel = (sku: ProductSku): string => {
  const attrs = parseVariantAttributes(sku.variantAttributes);
  const user = Object.entries(attrs)
    .filter(([key, value]) => !RESERVED_ATTR_KEYS.has(key) && typeof value !== "object")
    .map(([key, value]) => `${key}: ${value}`);
  if (user.length > 0) return user.join(" · ");
  return sku.sellerSku || sku.sku || `SKU #${sku.skuId ?? ""}`;
};

const parseParentProductId = (variantAttributes?: string): number | undefined => {
  if (!variantAttributes) return undefined;
  try {
    const parsed = JSON.parse(variantAttributes);
    const candidate = parsed?.parentProductId ?? parsed?.ParentProductId;
    if (typeof candidate === "number" && Number.isFinite(candidate) && candidate > 0) return candidate;
    if (typeof candidate === "string") {
      const parsedNumber = Number(candidate);
      if (Number.isFinite(parsedNumber) && parsedNumber > 0) return parsedNumber;
    }
  } catch {
    return undefined;
  }
  return undefined;
};

export function ProductsPage() {
  const queryClient = useQueryClient();
  const { token } = theme.useToken();
  // Theme-aware style for the inline SKU code chips — uses AntD tokens so the
  // text stays readable in both light and dark mode (a hard-coded light grey
  // background previously rendered the code invisible against dark text).
  const skuCodeStyle: React.CSSProperties = {
    fontSize: 11,
    background: token.colorFillSecondary,
    color: token.colorText,
    padding: "2px 6px",
    borderRadius: 4,
  };
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>(undefined);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedKeys, setExpandedKeys] = useState<readonly number[]>([]);

  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: fetchAllCategories,
    staleTime: 5 * 60 * 1000,
  });

  const { data, isLoading, isFetching, refetch } = useQuery<ProductWithStatus[]>({
    queryKey: ["admin-products-moderation"],
    queryFn: async () => {
      const products = await fetchProducts({
        pageNumber: 1,
        pageSize: 1000,
        includeSuspended: true,
      });

      const result = products
        .filter((product) => isModerationStatus(product.status))
        .map((product) => ({
          ...product,
          resolvedStatus: normalizeStatus(product.status),
        }));

      const missingImage = result.filter((product) => !product.imageUrl && !product.thumbnailUrl);
      if (missingImage.length > 0) {
        await Promise.all(
          missingImage.map(async (product) => {
            try {
              const skus = await fetchProductSkusByProductId(product.id);
              const defaultSku = skus.find((sku) => sku.isDefault) ?? skus[0];
              const image =
                defaultSku?.images?.find((img) => img.isPrimary)?.imageUrl ?? defaultSku?.images?.[0]?.imageUrl;
              if (image) {
                product.imageUrl = image;
                product.thumbnailUrl = image;
              }
            } catch {
              // ignore image enrichment failures for listing page
            }
          }),
        );
      }

      return result;
    },
  });

  const { data: selectedProduct, isLoading: isLoadingDetail } = useQuery({
    queryKey: ["admin-product-detail", selectedProductId],
    queryFn: () => fetchProductById(selectedProductId as number),
    enabled: !!selectedProductId,
  });

  const { data: selectedProductSkus = [], isLoading: isLoadingModalSkus } = useQuery({
    queryKey: ["admin-product-skus", selectedProductId],
    queryFn: () => fetchAdminProductSkusByProductId(selectedProductId as number),
    enabled: !!selectedProductId,
  });

  const findVariantChildrenOfProduct = async (parentProductId: number, candidates: ProductWithStatus[]) => {
    const checks = await Promise.all(
      candidates
        .filter((candidate) => candidate.id !== parentProductId)
        .map(async (candidate) => {
          try {
            const skus = await fetchProductSkusByProductId(candidate.id);
            const defaultSku = skus.find((sku) => sku.isDefault) ?? skus[0];
            const detectedParentId = parseParentProductId(defaultSku?.variantAttributes);
            return detectedParentId === parentProductId ? candidate.id : null;
          } catch {
            return null;
          }
        }),
    );
    return checks.filter((id): id is number => id !== null);
  };

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      productId,
      status,
      cascadeToVariants = false,
    }: StatusMutationInput): Promise<StatusMutationResult> => {
      await updateProductStatus(productId, status);
      const updatedProductIds = [productId];
      let cascadeCount = 0;

      if (status === "inactive" && cascadeToVariants) {
        let isChildVariant = false;
        try {
          const targetSkus = await fetchProductSkusByProductId(productId);
          const targetDefaultSku = targetSkus.find((sku) => sku.isDefault) ?? targetSkus[0];
          isChildVariant = !!parseParentProductId(targetDefaultSku?.variantAttributes);
        } catch {
          // Keep non-cascade behavior if relationship check fails.
        }

        if (!isChildVariant) {
          const candidates = data ?? [];
          const variantChildIds = await findVariantChildrenOfProduct(productId, candidates);
          if (variantChildIds.length > 0) {
            await Promise.all(variantChildIds.map((childId) => updateProductStatus(childId, "inactive")));
            updatedProductIds.push(...variantChildIds);
            cascadeCount = variantChildIds.length;
          }
        }
      }

      return { updatedProductIds, cascadeCount };
    },
    onSuccess: (result, variables) => {
      const message =
        variables.status === "active"
          ? "Product approved and visible on buyer page."
          : result.cascadeCount > 0
          ? `Product denied and ${result.cascadeCount} variant(s) were auto-disabled. It remains listed here under Needs Review.`
          : "Product denied and hidden from buyer page. It remains listed here under Needs Review.";
      toast.success(message);
      queryClient.setQueryData<ProductWithStatus[]>(["admin-products-moderation"], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map((item) =>
          result.updatedProductIds.includes(item.id)
            ? { ...item, resolvedStatus: variables.status, status: variables.status }
            : item,
        );
      });
      result.updatedProductIds.forEach((updatedId) => {
        queryClient.setQueryData(["admin-product-detail", updatedId], (oldData: any) =>
          oldData ? { ...oldData, status: variables.status } : oldData,
        );
      });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.[0] ||
        error?.message ||
        "Unable to update product status";
      toast.error(message);
    },
  });

  const toggleSkuMutation = useMutation({
    mutationFn: async (payload: { skuId: number; productId: number; isActive: boolean }) => {
      return updateProductSku(payload.skuId, { isActive: payload.isActive });
    },
    onSuccess: async (_sku, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-product-skus", variables.productId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-product-detail", variables.productId] }),
      ]);
      toast.success(variables.isActive ? "SKU approved" : "SKU denied");
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Unable to update SKU"),
  });

  const deleteSkuMutation = useMutation({
    mutationFn: (payload: { skuId: number; productId: number }) => deleteProductSku(payload.skuId),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-product-skus", variables.productId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-product-detail", variables.productId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-products-moderation"] }),
      ]);
      toast.success("SKU deleted");
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Unable to delete SKU"),
  });

  const products = data ?? [];

  const getEffectiveStatus = (product: ProductWithStatus): ProductStatus => {
    return normalizeStatus(product.resolvedStatus ?? product.status);
  };

  const filteredProducts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      const effectiveStatus = getEffectiveStatus(product);
      const matchesStatus = statusFilter === "all" || effectiveStatus === statusFilter;
      const name = product.name?.toLowerCase() ?? "";
      const category = product.categoryName?.toLowerCase() ?? "";
      const brand = product.brand?.toLowerCase() ?? "";
      const matchesKeyword = !keyword || name.includes(keyword) || category.includes(keyword) || brand.includes(keyword);
      const matchesCategory = !categoryFilter ||
        product.categoryIds?.includes(categoryFilter) ||
        product.categoryId === categoryFilter;
      return matchesStatus && matchesKeyword && matchesCategory;
    });
  }, [products, searchTerm, statusFilter, categoryFilter]);

  const detailContext = useMemo(() => {
    if (!selectedProduct) return null;
    const defaultSku = selectedProductSkus.find((sku) => sku.isDefault) ?? selectedProductSkus[0];
    const images = (defaultSku?.images?.length ? defaultSku.images : selectedProduct.images) ?? [];
    const selectedSkuValue = defaultSku?.sellerSku || selectedProduct.brand || selectedProduct.sku;
    const selectedSkuUpper = selectedSkuValue?.toUpperCase();
    const parent = selectedSkuUpper
      ? products
          .filter((p) => p.id !== selectedProduct.id && !!(p.brand || p.sku))
          .sort((a, b) => ((b.brand || b.sku)?.length ?? 0) - ((a.brand || a.sku)?.length ?? 0))
          .find((p) => {
            const parentSku = (p.brand || p.sku)?.toUpperCase();
            return !!parentSku && selectedSkuUpper.startsWith(`${parentSku}-`);
          })
      : undefined;
    return {
      defaultSku,
      images,
      parent,
      isChildVariant: !!parent,
      sellerSku: selectedSkuValue,
      parentSku: parent?.brand || parent?.sku,
    };
  }, [selectedProduct, selectedProductSkus, products]);

  const handleApprove = (productId: number) => {
    updateStatusMutation.mutate({ productId, status: "active", cascadeToVariants: false });
  };

  const handleDeny = (productId: number) => {
    updateStatusMutation.mutate({ productId, status: "inactive", cascadeToVariants: true });
  };

  // ---- Expanded SKU row component ----
  const ExpandedSkus = ({ productId }: { productId: number }) => {
    const {
      data: skus = [],
      isLoading: isLoadingSkus,
      isError,
    } = useQuery({
      queryKey: ["admin-product-skus", productId],
      queryFn: () => fetchAdminProductSkusByProductId(productId),
      enabled: expandedKeys.includes(productId),
    });

    if (isLoadingSkus) {
      return (
        <div style={{ padding: 16, display: "flex", justifyContent: "center" }}>
          <Spin size="small" />
        </div>
      );
    }
    if (isError) {
      return (
        <div style={{ padding: 12, textAlign: "center", color: "#ff4d4f", fontSize: 12 }}>
          Failed to load SKUs
        </div>
      );
    }
    if (skus.length === 0) {
      return (
        <div style={{ padding: 12 }}>
          <Empty description="No SKUs" />
        </div>
      );
    }

    return (
      <div style={{ padding: "4px 8px" }}>
        <Space size={6} style={{ marginBottom: 8 }}>
          <BranchesOutlined style={{ color: "#1677ff" }} />
          <Text strong>SKU Variants ({skus.length})</Text>
        </Space>
        <Table<ProductSku>
          size="small"
          rowKey={(r) => r.skuId ?? 0}
          dataSource={skus}
          pagination={false}
          columns={[
            {
              title: "Image",
              key: "image",
              width: 60,
              render: (_, r) => {
                const img = r.images?.find((i) => i.isPrimary) ?? r.images?.[0];
                return img?.imageUrl ? (
                  <img
                    src={img.imageUrl}
                    alt={r.sku}
                    style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 4 }}
                  />
                ) : (
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      background: "#f0f0f0",
                      borderRadius: 4,
                    }}
                  />
                );
              },
            },
            {
              title: "Variant",
              key: "variant",
              render: (_, r) => (
                <Space size={4} wrap>
                  {r.isDefault && <Tag color="gold">Default</Tag>}
                  <Text>{formatVariantLabel(r)}</Text>
                </Space>
              ),
            },
            {
              title: "SKU Code",
              key: "sku",
              width: 180,
              render: (_, r) => (
                <code style={skuCodeStyle}>
                  {r.sellerSku || r.sku}
                </code>
              ),
            },
            {
              title: "Price",
              dataIndex: "price",
              key: "price",
              width: 90,
              render: (p: number) => fmtVND(Number(p)),
            },
            {
              title: "Stock",
              dataIndex: "stock",
              key: "stock",
              width: 90,
              render: (s: number) => (
                <Tag color={s > 10 ? "green" : s > 0 ? "orange" : "red"}>{s}</Tag>
              ),
            },
            {
              title: "Status",
              dataIndex: "isActive",
              key: "isActive",
              width: 100,
              render: (active: boolean) =>
                active ? <AdminStatusTag status="active" label="Active" /> : <AdminStatusTag status="inactive" label="Inactive" />,
            },
            {
              title: "",
              key: "actions",
              width: 120,
              align: "right",
              render: (_, r) => (
                <Space size={0}>
                  <Tooltip title={r.isActive ? "Already active" : "Approve / activate"}>
                    <Button
                      type="text"
                      size="small"
                      icon={<CheckCircleOutlined style={{ color: r.isActive ? "#bfbfbf" : "#52c41a" }} />}
                      disabled={r.isActive || !r.skuId}
                      loading={toggleSkuMutation.isPending}
                      onClick={() =>
                        r.skuId && toggleSkuMutation.mutate({ skuId: r.skuId, productId, isActive: true })
                      }
                    />
                  </Tooltip>
                  <Tooltip title={!r.isActive ? "Already inactive" : "Deny / deactivate"}>
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<CloseCircleOutlined />}
                      disabled={!r.isActive || !r.skuId}
                      loading={toggleSkuMutation.isPending}
                      onClick={() =>
                        r.skuId && toggleSkuMutation.mutate({ skuId: r.skuId, productId, isActive: false })
                      }
                    />
                  </Tooltip>
                  <Popconfirm
                    title="Delete this SKU?"
                    description={
                      r.isDefault
                        ? "Default SKU cannot usually be deleted."
                        : "This SKU will be permanently removed."
                    }
                    onConfirm={() => r.skuId && deleteSkuMutation.mutate({ skuId: r.skuId, productId })}
                    okText="Delete"
                    cancelText="Cancel"
                    okButtonProps={{ danger: true }}
                    disabled={r.isDefault}
                  >
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={r.isDefault}
                    />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </div>
    );
  };

  const columns: ColumnsType<ProductWithStatus> = [
    {
      title: "Product",
      key: "product",
      render: (_, record) => (
        <Space>
          <div style={{ width: 44, height: 44, borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>
            <ImageWithFallback
              src={record.thumbnailUrl || record.imageUrl}
              alt={record.name}
              className="w-full h-full object-cover"
            />
          </div>
          <Space direction="vertical" size={0}>
            <Text strong>{record.name}</Text>
            <Text type="secondary" style={{ fontSize: 11 }}>
              ID: {record.id}
              {record.variantCount && record.variantCount > 1 ? (
                <>
                  {" · "}
                  <TagsOutlined /> {record.variantCount} SKUs
                </>
              ) : null}
            </Text>
          </Space>
        </Space>
      ),
    },
    {
      title: "Seller",
      dataIndex: "sellerName",
      key: "sellerName",
      width: 140,
      render: (v: string | undefined) => v || <Text type="secondary">-</Text>,
    },
    {
      title: "Category",
      dataIndex: "categoryName",
      key: "categoryName",
      width: 140,
      render: (value) => value || <Text type="secondary">-</Text>,
    },
    {
      title: "Price",
      dataIndex: "price",
      key: "price",
      width: 90,
      render: (price: number) => fmtVND(Number(price || 0)),
    },
    {
      title: "Status",
      key: "status",
      width: 120,
      render: (_, record) => {
        if (record.isSuspended) return <AdminStatusTag status="suspended" />;
        return getStatusTag(getEffectiveStatus(record));
      },
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      width: 140,
      render: (_, record) => (
        <Space size={0}>
          <Tooltip title="View details">
            <Button type="text" icon={<EyeOutlined />} onClick={() => setSelectedProductId(record.id)} />
          </Tooltip>
          <Tooltip title="Approve: show on buyer page">
            <Button
              type="text"
              icon={<CheckCircleOutlined style={{ color: "#52c41a" }} />}
              onClick={() => handleApprove(record.id)}
              loading={updateStatusMutation.isPending}
              disabled={getEffectiveStatus(record) === "active" || record.isSuspended}
            />
          </Tooltip>
          <Tooltip title="Deny: hide from buyer page (product stays in admin list)">
            <Button
              type="text"
              danger
              icon={<CloseCircleOutlined />}
              onClick={() => handleDeny(record.id)}
              loading={updateStatusMutation.isPending}
              disabled={getEffectiveStatus(record) === "inactive" || record.isSuspended}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  // Summary counts for moderation (active / inactive only)
  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let suspended = 0;
    for (const p of products) {
      const status = getEffectiveStatus(p);
      if (status === "active") active += 1;
      else inactive += 1;
      if (p.isSuspended) suspended += 1;
    }
    return { active, inactive, total: products.length, suspended };
  }, [products]);

  const summaryCards: Array<{
    key: ProductStatusFilter | "suspended";
    label: string;
    value: number;
    color: string;
    filterValue?: ProductStatusFilter;
  }> = [
    {
      key: "all",
      label: "All in moderation",
      value: counts.total,
      color: token.colorText,
      filterValue: "all",
    },
    {
      key: "inactive",
      label: "Needs review",
      value: counts.inactive,
      color: token.colorWarning,
      filterValue: "inactive",
    },
    {
      key: "active",
      label: "Approved",
      value: counts.active,
      color: token.colorSuccess,
      filterValue: "active",
    },
  ];

  if (counts.suspended > 0) {
    summaryCards.push({
      key: "suspended",
      label: "Suspended",
      value: counts.suspended,
      color: token.colorError,
    });
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 20 }}>
        <Title level={3} style={{ margin: 0 }}>
          Product Moderation
        </Title>
        <Text type="secondary">Approve, deny, and drill into product SKUs across the marketplace</Text>
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {summaryCards.map((card) => {
            const isSelected = card.filterValue ? statusFilter === card.filterValue : false;
            return (
              <Col key={card.key} flex="1" style={{ minWidth: 0 }}>
                <Card
                  size="small"
                  hoverable={!!card.filterValue}
                  onClick={
                    card.filterValue
                      ? () => {
                          setStatusFilter(card.filterValue as ProductStatusFilter);
                          setCurrentPage(1);
                        }
                      : undefined
                  }
                  styles={{
                    body: { padding: "16px 20px" },
                  }}
                  style={{
                    cursor: card.filterValue ? "pointer" : "default",
                    borderColor: isSelected ? card.color : token.colorBorder,
                    borderWidth: isSelected ? 2 : 1,
                    height: "100%",
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 700, color: card.color, lineHeight: 1.1 }}>
                    {card.value.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: token.colorTextSecondary, marginTop: 6 }}>
                    {card.label}
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>

      <Card styles={{ body: { padding: 16 } }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
          <Col flex="auto">
            <Input
              placeholder="Search by product name, brand, category..."
              prefix={<SearchOutlined />}
              allowClear
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </Col>
          <Col flex="200px">
            <Select
              style={{ width: "100%" }}
              placeholder="All Categories"
              allowClear
              showSearch
              optionFilterProp="label"
              value={categoryFilter}
              onChange={(value) => {
                setCategoryFilter(value);
                setCurrentPage(1);
              }}
              options={categories.map((c) => ({ value: c.categoryId, label: c.categoryName }))}
            />
          </Col>
          <Col flex="180px">
            <Select
              style={{ width: "100%" }}
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value as ProductStatusFilter);
                setCurrentPage(1);
              }}
              options={STATUS_FILTER_OPTIONS}
            />
          </Col>
          <Col flex="none">
            <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()} loading={isFetching}>
              Refresh
            </Button>
          </Col>
        </Row>

        <Table
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={filteredProducts}
          expandable={{
            expandedRowRender: (record) => <ExpandedSkus productId={record.id} />,
            expandedRowKeys: expandedKeys as number[],
            onExpandedRowsChange: (keys) => setExpandedKeys(keys as number[]),
            rowExpandable: () => true,
          }}
          pagination={{
            current: currentPage,
            pageSize,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: [10, 20, 50, 100],
            showTotal: (total) => `Total ${total} products`,
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
          }}
          locale={{ emptyText: "No products found for this status" }}
        />
      </Card>

      <Modal
        title="Product Details"
        open={!!selectedProductId}
        onCancel={() => setSelectedProductId(null)}
        width={820}
        footer={
          selectedProductId && selectedProduct ? (
            <Space>
              <Button
                onClick={() => handleDeny(selectedProduct.id)}
                danger
                icon={<CloseCircleOutlined />}
                loading={updateStatusMutation.isPending}
                disabled={normalizeStatus(selectedProduct.status) === "inactive" || selectedProduct.isSuspended}
              >
                Deny
              </Button>
              <Button
                type="primary"
                onClick={() => handleApprove(selectedProduct.id)}
                icon={<CheckCircleOutlined />}
                loading={updateStatusMutation.isPending}
                disabled={normalizeStatus(selectedProduct.status) === "active" || selectedProduct.isSuspended}
              >
                Approve
              </Button>
            </Space>
          ) : null
        }
      >
        {isLoadingDetail || !selectedProduct ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 24 }}>
            <Spin />
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Text strong>Product Images</Text>
                <div
                  style={{
                    marginTop: 8,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))",
                    gap: 8,
                  }}
                >
                  {(detailContext?.images?.length ?? 0) > 0 ? (
                    detailContext?.images.map((img, index) => (
                      <div key={img.imageId ?? `${img.imageUrl}-${index}`} style={{ position: "relative" }}>
                        <Image
                          src={img.imageUrl}
                          alt={img.altText || selectedProduct.name}
                          style={{ width: "100%", height: 90, objectFit: "cover", borderRadius: 6 }}
                        />
                        {img.isPrimary && (
                          <Tag color="blue" style={{ position: "absolute", top: 4, left: 4, margin: 0 }}>
                            Primary
                          </Tag>
                        )}
                      </div>
                    ))
                  ) : (
                    <Text type="secondary">No images</Text>
                  )}
                </div>
              </Col>
              <Col xs={24} md={12}>
                <Space direction="vertical" size={4} style={{ width: "100%" }}>
                  <Text>
                    <strong>Type:</strong>{" "}
                    {detailContext?.isChildVariant ? (
                      <Tag color="purple">Child Variant</Tag>
                    ) : (
                      <Tag color="green">Default Product</Tag>
                    )}
                  </Text>
                  <Text>
                    <strong>Parent:</strong>{" "}
                    {detailContext?.isChildVariant
                      ? `${detailContext.parent?.name} (SKU: ${detailContext.parentSku})`
                      : "None"}
                  </Text>
                  <Text>
                    <strong>Seller SKU:</strong> {detailContext?.sellerSku || "-"}
                  </Text>
                  <Text>
                    <strong>Backend SKU:</strong> {detailContext?.defaultSku?.sku || selectedProduct.sku || "-"}
                  </Text>
                  <Text>
                    <strong>Name:</strong> {selectedProduct.name}
                  </Text>
                  <Text>
                    <strong>Seller:</strong> {selectedProduct.sellerName || "-"}
                  </Text>
                  <Text>
                    <strong>Category:</strong> {selectedProduct.categoryName || "-"}
                  </Text>
                  <Text>
                    <strong>Brand:</strong> {selectedProduct.brand || "-"}
                  </Text>
                  <Text>
                    <strong>Price:</strong> {fmtVND(Number(selectedProduct.price || 0))}
                  </Text>
                  <Text>
                    <strong>Status:</strong>{" "}
                    {selectedProduct.isSuspended ? (
                      <AdminStatusTag status="suspended" />
                    ) : (
                      getStatusTag(
                        normalizeStatus(
                          products.find((p) => p.id === selectedProduct.id)?.resolvedStatus ??
                            selectedProduct.status,
                        ),
                      )
                    )}
                  </Text>
                </Space>
              </Col>
            </Row>

            {selectedProduct.description && (
              <div>
                <Text strong>Description</Text>
                <div style={{ marginTop: 4, color: "rgba(0,0,0,0.65)" }}>{selectedProduct.description}</div>
              </div>
            )}

            <div>
              <Space size={6} style={{ marginBottom: 8 }}>
                <BranchesOutlined style={{ color: "#1677ff" }} />
                <Text strong>All SKUs ({selectedProductSkus.length})</Text>
              </Space>
              {isLoadingModalSkus ? (
                <div style={{ display: "flex", justifyContent: "center", padding: 16 }}>
                  <Spin size="small" />
                </div>
              ) : selectedProductSkus.length === 0 ? (
                <Empty description="No SKUs" />
              ) : (
                <Table<ProductSku>
                  size="small"
                  rowKey={(r) => r.skuId ?? 0}
                  dataSource={selectedProductSkus}
                  pagination={false}
                  columns={[
                    {
                      title: "Variant",
                      key: "variant",
                      render: (_, r) => (
                        <Space size={4} wrap>
                          {r.isDefault && <Tag color="gold">Default</Tag>}
                          <Text>{formatVariantLabel(r)}</Text>
                        </Space>
                      ),
                    },
                    {
                      title: "SKU",
                      key: "sku",
                      width: 160,
                      render: (_, r) => (
                        <code style={skuCodeStyle}>
                          {r.sellerSku || r.sku}
                        </code>
                      ),
                    },
                    {
                      title: "Price",
                      dataIndex: "price",
                      key: "price",
                      width: 80,
                      render: (p: number) => fmtVND(Number(p)),
                    },
                    {
                      title: "Stock",
                      dataIndex: "stock",
                      key: "stock",
                      width: 70,
                      render: (s: number) => (
                        <Tag color={s > 10 ? "green" : s > 0 ? "orange" : "red"}>{s}</Tag>
                      ),
                    },
                    {
                      title: "Active",
                      dataIndex: "isActive",
                      key: "isActive",
                      width: 90,
                      render: (active: boolean) =>
                        active ? <AdminStatusTag status="active" label="Active" /> : <AdminStatusTag status="inactive" label="Inactive" />,
                    },
                    {
                      title: "",
                      key: "actions",
                      width: 120,
                      align: "right",
                      render: (_, r) => (
                        <Space size={0}>
                          <Tooltip title={r.isActive ? "Already active" : "Approve"}>
                            <Button
                              type="text"
                              size="small"
                              icon={<CheckCircleOutlined style={{ color: r.isActive ? "#bfbfbf" : "#52c41a" }} />}
                              disabled={r.isActive || !r.skuId}
                              loading={toggleSkuMutation.isPending}
                              onClick={() =>
                                r.skuId &&
                                toggleSkuMutation.mutate({
                                  skuId: r.skuId,
                                  productId: selectedProduct.id,
                                  isActive: true,
                                })
                              }
                            />
                          </Tooltip>
                          <Tooltip title={!r.isActive ? "Already inactive" : "Deny"}>
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<CloseCircleOutlined />}
                              disabled={!r.isActive || !r.skuId}
                              loading={toggleSkuMutation.isPending}
                              onClick={() =>
                                r.skuId &&
                                toggleSkuMutation.mutate({
                                  skuId: r.skuId,
                                  productId: selectedProduct.id,
                                  isActive: false,
                                })
                              }
                            />
                          </Tooltip>
                          <Popconfirm
                            title="Delete this SKU?"
                            description={
                              r.isDefault
                                ? "Default SKU cannot usually be deleted."
                                : "This SKU will be permanently removed."
                            }
                            onConfirm={() =>
                              r.skuId && deleteSkuMutation.mutate({ skuId: r.skuId, productId: selectedProduct.id })
                            }
                            okText="Delete"
                            cancelText="Cancel"
                            okButtonProps={{ danger: true }}
                            disabled={r.isDefault}
                          >
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<DeleteOutlined />}
                              disabled={r.isDefault}
                            />
                          </Popconfirm>
                        </Space>
                      ),
                    },
                  ]}
                />
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
