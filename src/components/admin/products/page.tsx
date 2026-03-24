import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Card, Col, Image, Input, Modal, Row, Select, Space, Table, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ImageWithFallback } from "../../shared/components/image-with-fallback";
import { toast } from "sonner";
import { fetchProductById, fetchProductSkusByProductId, fetchProducts, Product, updateProductStatus } from "../../../lib/api";

const { Title, Text } = Typography;

type ProductStatus = "active" | "inactive" | "draft" | "archived";
type ProductStatusFilter = ProductStatus | "all";
type ProductWithStatus = Product & { resolvedStatus: ProductStatus };

const STATUS_OPTIONS: Array<{ value: ProductStatusFilter; label: string; color: string }> = [
  { value: "all", label: "All Statuses", color: "default" },
  { value: "inactive", label: "Needs Review", color: "orange" },
  { value: "active", label: "Approved", color: "green" },
  { value: "draft", label: "Draft", color: "gold" },
  { value: "archived", label: "Archived", color: "default" },
];

const getStatusTag = (status: string | undefined) => {
  const normalized = (status ?? "inactive").toLowerCase();
  const found = STATUS_OPTIONS.find((option) => option.value === normalized);
  return (
    <Tag color={found?.color ?? "default"}>
      {found?.label ?? normalized}
    </Tag>
  );
};

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("all");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, refetch } = useQuery<ProductWithStatus[]>({
    queryKey: ["admin-products-moderation"],
    queryFn: async () => {
      const statuses: ProductStatus[] = ["active", "inactive", "draft", "archived"];
      const lists = await Promise.all(
        statuses.map(async (status) => {
          const products = await fetchProducts({
            pageNumber: 1,
            pageSize: 500,
            status,
          });
          return products.map((product) => ({
            ...product,
            resolvedStatus: status,
          }));
        }),
      );

      const merged = new Map<number, ProductWithStatus>();
      for (const list of lists) {
        for (const item of list) {
          if (!merged.has(item.id)) {
            merged.set(item.id, item);
          }
        }
      }

      const result = Array.from(merged.values());
      const missingImage = result.filter((product) => !product.imageUrl && !product.thumbnailUrl);
      if (missingImage.length > 0) {
        await Promise.all(
          missingImage.map(async (product) => {
            try {
              const skus = await fetchProductSkusByProductId(product.id);
              const defaultSku = skus.find((sku) => sku.isDefault) ?? skus[0];
              const image = defaultSku?.images?.find((img) => img.isPrimary)?.imageUrl ?? defaultSku?.images?.[0]?.imageUrl;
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

  const { data: selectedProductSkus = [], isLoading: isLoadingSkus } = useQuery({
    queryKey: ["admin-product-skus", selectedProductId],
    queryFn: () => fetchProductSkusByProductId(selectedProductId as number),
    enabled: !!selectedProductId,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ productId, status }: { productId: number; status: "active" | "inactive" }) =>
      updateProductStatus(productId, status),
    onSuccess: (_, variables) => {
      const message =
        variables.status === "active"
          ? "Product approved and visible on buyer page."
          : "Product denied and hidden from buyer page.";
      toast.success(message);
      queryClient.setQueryData<ProductWithStatus[]>(["admin-products-moderation"], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map((item) =>
          item.id === variables.productId
            ? { ...item, resolvedStatus: variables.status, status: variables.status }
            : item,
        );
      });
      queryClient.setQueryData(["admin-product-detail", variables.productId], (oldData: any) =>
        oldData ? { ...oldData, status: variables.status } : oldData,
      );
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

  const products = data ?? [];

  const getEffectiveStatus = (product: ProductWithStatus): ProductStatus => {
    return product.resolvedStatus;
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
      return matchesStatus && matchesKeyword;
    });
  }, [products, searchTerm, statusFilter]);

  const detailContext = useMemo(() => {
    if (!selectedProduct) return null;
    const defaultSku = selectedProductSkus.find((sku) => sku.isDefault) ?? selectedProductSkus[0];
    const images = (defaultSku?.images?.length ? defaultSku.images : selectedProduct.images) ?? [];
    // Parent-child relation in this project is encoded in seller SKU format: PARENT-SUFFIX.
    // Use seller SKU first (from variantAttributes), fallback to brand (seller page stores full SKU there).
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
    updateStatusMutation.mutate({ productId, status: "active" });
  };

  const handleDeny = (productId: number) => {
    updateStatusMutation.mutate({ productId, status: "inactive" });
  };

  const columns: ColumnsType<ProductWithStatus> = [
    {
      title: "Product",
      key: "product",
      render: (_, record) => (
        <Space>
          <div style={{ width: 48, height: 48, borderRadius: 8, overflow: "hidden" }}>
            <ImageWithFallback
              src={record.thumbnailUrl || record.imageUrl}
              alt={record.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <Text strong>{record.name}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              ID: {record.id}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Category",
      dataIndex: "categoryName",
      key: "categoryName",
      render: (value) => value || "-",
    },
    {
      title: "Brand",
      dataIndex: "brand",
      key: "brand",
      render: (value) => value || "-",
    },
    {
      title: "Price",
      dataIndex: "price",
      key: "price",
      render: (price: number) => `$${Number(price || 0).toFixed(2)}`,
    },
    {
      title: "Status",
      key: "status",
      render: (_, record) => getStatusTag(getEffectiveStatus(record)),
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      render: (_, record) => (
        <Space>
          <Tooltip title="View details">
            <Button type="text" icon={<EyeOutlined />} onClick={() => setSelectedProductId(record.id)} />
          </Tooltip>
          <Tooltip title="Approve: show on buyer page">
            <Button
              type="text"
              icon={<CheckCircleOutlined style={{ color: "#52c41a" }} />}
              onClick={() => handleApprove(record.id)}
              loading={updateStatusMutation.isPending}
            />
          </Tooltip>
          <Tooltip title="Deny: hide from buyer page">
            <Button
              type="text"
              danger
              icon={<CloseCircleOutlined />}
              onClick={() => handleDeny(record.id)}
              loading={updateStatusMutation.isPending}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>Product Approval</Title>
          <Text type="secondary">Approve or deny product visibility on buyer pages</Text>
        </Col>
      </Row>

      <Card
        title="Product Moderation"
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
              Refresh
            </Button>
          </Space>
        }
      >
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col flex="auto">
            <Input
              placeholder="Search by product name, brand, category..."
              prefix={<SearchOutlined />}
              allowClear
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </Col>
          <Col flex="240px">
            <Select
              style={{ width: "100%" }}
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value as ProductStatusFilter);
                setCurrentPage(1);
              }}
              options={STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
            />
          </Col>
        </Row>

        <Table
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={filteredProducts}
          pagination={{
            current: currentPage,
            pageSize,
            showSizeChanger: true,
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
        footer={
          selectedProductId && selectedProduct ? (
            <Space>
              <Button onClick={() => handleDeny(selectedProduct.id)} danger loading={updateStatusMutation.isPending}>
                Deny
              </Button>
              <Button type="primary" onClick={() => handleApprove(selectedProduct.id)} loading={updateStatusMutation.isPending}>
                Approve
              </Button>
            </Space>
          ) : null
        }
      >
        {isLoadingDetail || isLoadingSkus || !selectedProduct ? (
          <Text type="secondary">Loading product details...</Text>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <Text strong>Product Images:</Text>
              <div style={{ marginTop: 8, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 8 }}>
                {(detailContext?.images?.length ?? 0) > 0 ? (
                  detailContext?.images.map((img, index) => (
                    <div key={img.imageId ?? `${img.imageUrl}-${index}`} style={{ position: "relative" }}>
                      <Image
                        src={img.imageUrl}
                        alt={img.altText || selectedProduct.name}
                        style={{ width: "100%", height: 96, objectFit: "cover", borderRadius: 8 }}
                      />
                      {img.isPrimary && (
                        <Tag color="blue" style={{ position: "absolute", top: 6, left: 6, margin: 0 }}>
                          Primary
                        </Tag>
                      )}
                    </div>
                  ))
                ) : (
                  <Text type="secondary">No images available</Text>
                )}
              </div>
            </div>
            <Text>
              <strong>Product Type:</strong>{" "}
              {detailContext?.isChildVariant ? (
                <Tag color="purple">Child Variant</Tag>
              ) : (
                <Tag color="green">Default Product</Tag>
              )}
            </Text>
            <Text>
              <strong>Parent Product:</strong>{" "}
              {detailContext?.isChildVariant
                ? `${detailContext.parent?.name} (SKU: ${detailContext.parentSku})`
                : "None (this is a default product)"}
            </Text>
            <Text>
              <strong>Seller SKU:</strong> {detailContext?.sellerSku || "-"}
            </Text>
            <Text>
              <strong>Backend SKU:</strong> {detailContext?.defaultSku?.sku || selectedProduct.sku || "-"}
            </Text>
            <Text><strong>Name:</strong> {selectedProduct.name}</Text>
            <Text><strong>Category:</strong> {selectedProduct.categoryName || "-"}</Text>
            <Text><strong>Brand:</strong> {selectedProduct.brand || "-"}</Text>
            <Text><strong>Price:</strong> ${Number(selectedProduct.price || 0).toFixed(2)}</Text>
            <Text><strong>Status:</strong> {getStatusTag(selectedProduct.status)}</Text>
            <Text><strong>Description:</strong> {selectedProduct.description || "-"}</Text>
          </div>
        )}
      </Modal>
    </div>
  );
}
