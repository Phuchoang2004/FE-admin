import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Modal,
  Select as AntSelect,
  Image as AntImage,
  Card as AntCard,
  Button as AntButton,
  Popconfirm,
  Table,
  Tag,
  Input as AntInput,
  InputNumber,
  Row,
  Col,
  Typography,
  Space,
  Divider,
  Switch,
  Empty,
} from "antd";
import {
  DeleteOutlined,
  StarFilled,
  StarOutlined,
  PlusOutlined,
  EditOutlined,
  SearchOutlined,
  ReloadOutlined,
  FolderAddOutlined,
  FolderOutlined,
  AppstoreOutlined,
} from "@ant-design/icons";
import { Upload, Image as ImageIcon, FolderTree, Loader2 } from "lucide-react";
import { Button } from "../../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { toast } from "sonner";
import type { ColumnsType } from "antd/es/table";
import {
  Category,
  CategoryPayload,
  deleteCategory,
  fetchAllCategories,
  getUploadUrl,
  saveCategory,
  uploadFile,
} from "../../../lib/api";

const { Title, Text } = Typography;

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

interface ImageDraft {
  url: string;
  file?: File;
}

interface CategoryFormData {
  name: string;
  description: string;
  parentCategoryId: number | null;
  displayOrder: number;
  isCore: boolean;
  isActive: boolean;
  image: ImageDraft | null;
}

const emptyForm: CategoryFormData = {
  name: "",
  description: "",
  parentCategoryId: null,
  displayOrder: 0,
  isCore: false,
  isActive: true,
  image: null,
};

type TypeFilter = "all" | "core" | "collection";
type StatusFilter = "all" | "active" | "inactive";
type ParentFilter = "all" | "root" | "child";

export function CategoriesPage() {
  const queryClient = useQueryClient();

  // ---- Modal state ----
  const [form, setForm] = useState<CategoryFormData>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const imageInputRef = useRef<HTMLInputElement>(null);

  // ---- Pagination / table / filters ----
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [parentFilter, setParentFilter] = useState<ParentFilter>("all");
  const [expandedKeys, setExpandedKeys] = useState<readonly number[]>([]);

  const { data: categories = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: fetchAllCategories,
  });

  // ---- Derived: tree data ----
  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentCategoryId),
    [categories],
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<number, Category[]>();
    for (const cat of categories) {
      if (cat.parentCategoryId) {
        const list = map.get(cat.parentCategoryId) ?? [];
        list.push(cat);
        map.set(cat.parentCategoryId, list);
      }
    }
    for (const [, list] of map) {
      list.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    }
    return map;
  }, [categories]);

  const parentOptions = useMemo(
    () =>
      rootCategories
        .filter((c) => c.categoryId !== editingId)
        .map((c) => ({
          value: c.categoryId,
          label: c.categoryName,
          searchText: `${c.categoryName} ${c.slug}`.toLowerCase(),
          isCore: c.isCore,
          slug: c.slug,
        })),
    [rootCategories, editingId],
  );

  const selectedParent = useMemo(() => {
    if (!form.parentCategoryId) return null;
    return categories.find((c) => c.categoryId === form.parentCategoryId) ?? null;
  }, [form.parentCategoryId, categories]);

  // ---- Filtering for table ----
  const filteredRoots = useMemo(() => {
    const source = parentFilter === "child" ? categories.filter((c) => c.parentCategoryId) : rootCategories;
    return source.filter((cat) => {
      if (parentFilter === "root" && cat.parentCategoryId) return false;
      if (parentFilter === "child" && !cat.parentCategoryId) return false;

      const matchesSearch = searchText
        ? cat.categoryName.toLowerCase().includes(searchText.toLowerCase()) ||
          cat.slug?.toLowerCase().includes(searchText.toLowerCase())
        : true;
      const matchesType =
        typeFilter === "core" ? cat.isCore : typeFilter === "collection" ? !cat.isCore : true;
      const matchesStatus =
        statusFilter === "active" ? cat.isActive : statusFilter === "inactive" ? !cat.isActive : true;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [rootCategories, categories, searchText, typeFilter, statusFilter, parentFilter]);

  // ---- Mutations ----
  const saveMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: CategoryPayload }) => saveCategory(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success(editingId ? "Category updated" : "Category created");
      resetForm();
      setIsModalOpen(false);
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || err?.message || "Unable to save category"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category deleted");
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || err?.message || "Unable to delete category"),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ categoryId, isActive }: { categoryId: number; isActive: boolean }) =>
      saveCategory(categoryId, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category status updated");
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || err?.message || "Unable to update status"),
  });

  // ---- Handlers ----
  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setActiveTab("basic");
  };

  const handleReset = () => {
    setSearchText("");
    setTypeFilter("all");
    setStatusFilter("all");
    setParentFilter("all");
    setCurrentPage(1);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error(`"${file.name}" is not a valid image.`);
      return;
    }
    setForm((prev) => ({ ...prev, image: { url: URL.createObjectURL(file), file } }));
    if (e.target) e.target.value = "";
  };

  const removeImage = () => {
    setForm((prev) => ({ ...prev, image: null }));
  };

  const handleCreate = (parentId?: number) => {
    resetForm();
    if (parentId) {
      const parent = categories.find((c) => c.categoryId === parentId);
      setForm({
        ...emptyForm,
        parentCategoryId: parentId,
        isCore: parent?.isCore ?? false,
      });
    }
    setIsModalOpen(true);
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.categoryId);
    setForm({
      name: category.categoryName,
      description: category.description ?? "",
      parentCategoryId: category.parentCategoryId ?? null,
      displayOrder: category.displayOrder ?? 0,
      isCore: category.isCore,
      isActive: category.isActive,
      image: category.imageUrl ? { url: getUploadUrl(category.imageUrl) } : null,
    });
    setActiveTab("basic");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Category name is required");
      setActiveTab("basic");
      return;
    }

    let imageUrl: string | undefined;
    if (form.image?.file) {
      try {
        setIsUploading(true);
        imageUrl = await uploadFile(form.image.file);
      } catch {
        toast.error("Failed to upload image");
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    } else if (form.image?.url) {
      imageUrl = form.image.url.startsWith("http") ? undefined : form.image.url;
    } else if (editingId) {
      imageUrl = undefined;
    }

    const payload: CategoryPayload = {
      name: form.name.trim(),
      parentCategoryId: form.parentCategoryId ?? undefined,
      description: form.description.trim() || undefined,
      imageUrl,
      displayOrder: form.displayOrder ?? 0,
      isCore: form.isCore,
      isActive: form.isActive,
    };

    saveMutation.mutate({ id: editingId ?? undefined, payload });
  };

  // ---- Expanded row: children ----
  const ExpandedChildren = ({ parentId }: { parentId: number }) => {
    const children = childrenByParent.get(parentId) ?? [];

    if (children.length === 0) {
      return (
        <div className="py-3">
          <Empty description="No sub-categories yet" image={Empty.PRESENTED_IMAGE_SIMPLE}>
            <AntButton
              size="small"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleCreate(parentId)}
            >
              Add Sub-category
            </AntButton>
          </Empty>
        </div>
      );
    }

    return (
      <div className="py-2 px-1">
        <div className="flex items-center justify-between mb-2">
          <Space size={6}>
            <FolderTree className="size-4 text-blue-500" />
            <Text strong>Sub-categories ({children.length})</Text>
          </Space>
          <AntButton
            size="small"
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => handleCreate(parentId)}
          >
            Add Sub-category
          </AntButton>
        </div>
        <Table<Category>
          size="small"
          rowKey="categoryId"
          dataSource={children}
          pagination={false}
          columns={[
            {
              title: "Image",
              key: "image",
              width: 60,
              render: (_, r) =>
                r.imageUrl ? (
                  <img
                    src={getUploadUrl(r.imageUrl)}
                    alt={r.categoryName}
                    style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 4 }}
                  />
                ) : (
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      background: "#f0f0f0",
                      borderRadius: 4,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <ImageIcon className="size-4" style={{ color: "#999" }} />
                  </div>
                ),
            },
            {
              title: "Name",
              key: "name",
              render: (_, r) => <Text>{r.categoryName}</Text>,
            },
            {
              title: "Slug",
              key: "slug",
              width: 180,
              render: (_, r) => (
                <code style={{ fontSize: 11, background: "#f5f5f5", padding: "2px 6px", borderRadius: 4 }}>
                  {r.slug || "-"}
                </code>
              ),
            },
            {
              title: "Type",
              key: "type",
              width: 110,
              render: (_, r) =>
                r.isCore ? (
                  <Tag color="blue">Core</Tag>
                ) : (
                  <Tag color="purple">Collection</Tag>
                ),
            },
            {
              title: "Order",
              dataIndex: "displayOrder",
              key: "displayOrder",
              width: 70,
              render: (v: number | undefined) => v ?? 0,
            },
            {
              title: "Active",
              key: "isActive",
              width: 80,
              render: (_, r) => (
                <Switch
                  size="small"
                  checked={r.isActive}
                  loading={toggleMutation.isPending}
                  onChange={(checked) =>
                    toggleMutation.mutate({ categoryId: r.categoryId, isActive: checked })
                  }
                />
              ),
            },
            {
              title: "",
              key: "actions",
              width: 90,
              align: "right",
              render: (_, r) => (
                <Space size={0}>
                  <AntButton
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => handleEdit(r)}
                  />
                  {(r.productCount > 0 || r.childCount > 0) ? (
                    <AntButton
                      type="text"
                      size="small"
                      danger
                      disabled
                      icon={<DeleteOutlined />}
                      title={r.productCount > 0
                        ? `Cannot delete — ${r.productCount} product(s) assigned`
                        : `Cannot delete — ${r.childCount} child category(ies) exist`}
                    />
                  ) : (
                    <Popconfirm
                      title="Delete category?"
                      description="This sub-category will be permanently removed."
                      onConfirm={() => deleteMutation.mutate(r.categoryId)}
                      okText="Delete"
                      cancelText="Cancel"
                      okButtonProps={{ danger: true }}
                    >
                      <AntButton type="text" size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </div>
    );
  };

  // ---- Table columns ----
  const columns: ColumnsType<Category> = [
    {
      title: "Image",
      key: "image",
      width: 70,
      render: (_, r) =>
        r.imageUrl ? (
          <img
            src={getUploadUrl(r.imageUrl)}
            alt={r.categoryName}
            style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 4 }}
          />
        ) : (
          <div
            style={{
              width: 44,
              height: 44,
              background: "#f0f0f0",
              borderRadius: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ImageIcon className="size-5" style={{ color: "#999" }} />
          </div>
        ),
    },
    {
      title: "Name",
      dataIndex: "categoryName",
      key: "categoryName",
      render: (name: string, record) => {
        const childCount = childrenByParent.get(record.categoryId)?.length ?? 0;
        return (
          <Space direction="vertical" size={0}>
            <Text strong>{name}</Text>
            {childCount > 0 && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                <AppstoreOutlined /> {childCount} sub-categories
              </Text>
            )}
          </Space>
        );
      },
      sorter: (a, b) => a.categoryName.localeCompare(b.categoryName),
    },
    {
      title: "Slug",
      dataIndex: "slug",
      key: "slug",
      width: 180,
      render: (slug: string) => (
        <code style={{ fontSize: 11, background: "#f5f5f5", padding: "2px 6px", borderRadius: 4 }}>
          {slug || "-"}
        </code>
      ),
    },
    {
      title: "Parent",
      key: "parent",
      width: 150,
      render: (_, record) => {
        if (!record.parentCategoryId) return <Tag color="default">Root</Tag>;
        const parent = categories.find((c) => c.categoryId === record.parentCategoryId);
        return <Tag>{parent?.categoryName ?? `#${record.parentCategoryId}`}</Tag>;
      },
    },
    {
      title: "Type",
      key: "type",
      width: 120,
      render: (_, record) =>
        record.isCore ? (
          <Tag color="blue">Core</Tag>
        ) : (
          <Tag color="purple">Collection</Tag>
        ),
      filters: [
        { text: "Core", value: "core" },
        { text: "Collection", value: "collection" },
      ],
      onFilter: (value, record) => (value === "core" ? record.isCore : !record.isCore),
    },
    {
      title: "Order",
      dataIndex: "displayOrder",
      key: "displayOrder",
      width: 80,
      render: (v: number | undefined) => v ?? 0,
      sorter: (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
    },
    {
      title: "Active",
      key: "isActive",
      width: 90,
      render: (_, record) => (
        <Switch
          checked={record.isActive}
          loading={toggleMutation.isPending}
          onChange={(checked) =>
            toggleMutation.mutate({ categoryId: record.categoryId, isActive: checked })
          }
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      width: 150,
      render: (_, record) => (
        <Space size={0}>
          <AntButton
            type="text"
            icon={<PlusOutlined />}
            title="Add sub-category"
            onClick={() => handleCreate(record.categoryId)}
          />
          <AntButton
            type="text"
            icon={<EditOutlined />}
            title="Edit category"
            onClick={() => handleEdit(record)}
          />
          {(record.productCount > 0 || record.childCount > 0) ? (
            <AntButton
              type="text"
              danger
              disabled
              icon={<DeleteOutlined />}
              title={record.productCount > 0
                ? `Cannot delete — ${record.productCount} product(s) assigned. Reassign products first.`
                : `Cannot delete — ${record.childCount} sub-category(ies) exist. Delete children first.`}
            />
          ) : (
            <Popconfirm
              title="Delete category"
              description="This category will be permanently removed."
              onConfirm={() => deleteMutation.mutate(record.categoryId)}
              okText="Delete"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <AntButton type="text" danger icon={<DeleteOutlined />} title="Delete" />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const slugPreview = useMemo(() => slugify(form.name) || "auto-slug", [form.name]);
  const isChild = form.parentCategoryId !== null;

  return (
    <div style={{ padding: 24 }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>
            Category Management
          </Title>
          <Text type="secondary">
            Manage product categories. Core categories power browsing; Collections are curated groupings.
          </Text>
        </Col>
        <Col>
          <AntButton
            type="primary"
            icon={<FolderAddOutlined />}
            onClick={() => handleCreate()}
          >
            New Category
          </AntButton>
        </Col>
      </Row>

      <AntCard styles={{ body: { padding: 16 } }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
          <Col flex="auto">
            <AntInput.Search
              placeholder="Search by name or slug..."
              allowClear
              enterButton={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onSearch={(v) => {
                setSearchText(v);
                setCurrentPage(1);
              }}
            />
          </Col>
          <Col flex="170px">
            <AntSelect
              placeholder="Type"
              style={{ width: "100%" }}
              value={typeFilter}
              onChange={(v) => {
                setTypeFilter(v ?? "all");
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "All Types" },
                { value: "core", label: "Core" },
                { value: "collection", label: "Collection" },
              ]}
            />
          </Col>
          <Col flex="170px">
            <AntSelect
              placeholder="Status"
              style={{ width: "100%" }}
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v ?? "all");
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "All Status" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
              ]}
            />
          </Col>
          <Col flex="170px">
            <AntSelect
              placeholder="Level"
              style={{ width: "100%" }}
              value={parentFilter}
              onChange={(v) => {
                setParentFilter(v ?? "all");
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "All Levels" },
                { value: "root", label: "Root only" },
                { value: "child", label: "Sub-categories" },
              ]}
            />
          </Col>
          <Col flex="none">
            <Space>
              <AntButton icon={<ReloadOutlined />} onClick={handleReset}>
                Reset
              </AntButton>
              <AntButton onClick={() => refetch()}>Refresh</AntButton>
            </Space>
          </Col>
        </Row>

        <Table
          columns={columns}
          dataSource={filteredRoots}
          rowKey="categoryId"
          loading={isLoading}
          rowClassName={(record) => (!record.isActive ? "opacity-40" : "")}
          expandable={{
            expandedRowRender: (record) => <ExpandedChildren parentId={record.categoryId} />,
            expandedRowKeys: expandedKeys as number[],
            onExpandedRowsChange: (keys) => setExpandedKeys(keys as number[]),
            rowExpandable: (record) => !record.parentCategoryId,
          }}
          pagination={{
            current: currentPage,
            pageSize,
            total: filteredRoots.length,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} categories`,
            pageSizeOptions: [10, 20, 50, 100],
            onChange: (p, s) => {
              setCurrentPage(p);
              setPageSize(s);
            },
          }}
          locale={{
            emptyText: (
              <div style={{ padding: 32, textAlign: "center" }}>
                <FolderOutlined style={{ fontSize: 32, opacity: 0.5 }} />
                <p style={{ color: "#999", marginTop: 8 }}>
                  No categories yet. Create your first one.
                </p>
              </div>
            ),
          }}
        />
      </AntCard>

      {/* ============== CATEGORY CREATE / EDIT MODAL ============== */}
      <Modal
        title={editingId ? "Edit Category" : isChild ? "Create Sub-category" : "Create Category"}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          resetForm();
        }}
        footer={null}
        width={860}
        destroyOnClose
      >
        <form onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-2">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="image">Image</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="mt-4">
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                <div>
                  <Text strong>
                    Category Name <span style={{ color: "#ff4d4f" }}>*</span>
                  </Text>
                  <AntInput
                    placeholder="e.g. Electronics, Summer Collection"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    size="middle"
                  />
                </div>

                <div>
                  <Text strong>Description</Text>
                  <AntInput.TextArea
                    placeholder="Describe this category..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <Row gutter={12}>
                  <Col xs={24} sm={12}>
                    <Text strong>Display Order</Text>
                    <InputNumber
                      min={0}
                      step={1}
                      value={form.displayOrder}
                      onChange={(v) => setForm({ ...form, displayOrder: Number(v ?? 0) })}
                      style={{ width: "100%" }}
                    />
                  </Col>
                  <Col xs={12} sm={6}>
                    <Text strong>Type</Text>
                    <div style={{ paddingTop: 6 }}>
                      <Space>
                        <Switch
                          checked={form.isCore}
                          onChange={(checked) => setForm({ ...form, isCore: checked })}
                        />
                        <Text type={form.isCore ? "success" : "secondary"}>
                          {form.isCore ? "Core" : "Collection"}
                        </Text>
                      </Space>
                    </div>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Text strong>Active</Text>
                    <div style={{ paddingTop: 6 }}>
                      <Space>
                        <Switch
                          checked={form.isActive}
                          onChange={(checked) => setForm({ ...form, isActive: checked })}
                        />
                        <Text type={form.isActive ? "success" : "secondary"}>
                          {form.isActive ? "Active" : "Inactive"}
                        </Text>
                      </Space>
                    </div>
                  </Col>
                </Row>

                <Divider style={{ margin: "8px 0" }} orientation="left" orientationMargin={0}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    <FolderTree className="inline size-3 mr-1" /> Hierarchy
                  </Text>
                </Divider>

                <div>
                  <Text strong>Parent Category (optional - makes this a sub-category)</Text>
                  <AntSelect
                    showSearch
                    allowClear
                    placeholder="Search root categories by name or slug..."
                    value={form.parentCategoryId ?? undefined}
                    onChange={(value) => {
                      if (value == null) {
                        setForm({ ...form, parentCategoryId: null });
                        return;
                      }
                      const parent = categories.find((c) => c.categoryId === value);
                      setForm({
                        ...form,
                        parentCategoryId: value,
                        isCore: parent?.isCore ?? form.isCore,
                      });
                    }}
                    options={parentOptions}
                    filterOption={(input, option) => {
                      const opt = parentOptions.find((o) => o.value === option?.value);
                      return opt?.searchText.includes(input.toLowerCase()) ?? false;
                    }}
                    optionRender={(option) => {
                      const opt = parentOptions.find((o) => o.value === option.value);
                      return (
                        <div className="flex items-center justify-between py-1">
                          <span>{opt?.label}</span>
                          <Space size={4}>
                            {opt?.isCore ? (
                              <Tag color="blue">Core</Tag>
                            ) : (
                              <Tag color="purple">Collection</Tag>
                            )}
                            {opt?.slug && (
                              <code className="text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                                {opt.slug}
                              </code>
                            )}
                          </Space>
                        </div>
                      );
                    }}
                    style={{ width: "100%" }}
                  />
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {isChild
                      ? "This is a sub-category. It will inherit the parent's type by default."
                      : "Leave empty to create a root category."}
                  </Text>
                </div>

                {isChild && selectedParent && (
                  <div className="p-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded">
                    <div className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                      <FolderTree className="size-4" />
                      <span className="text-sm font-medium">
                        Child of "{selectedParent.categoryName}"
                      </span>
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                      Parent slug:{" "}
                      <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">
                        {selectedParent.slug}
                      </code>
                    </p>
                  </div>
                )}

                <div className="p-2 rounded border bg-muted/40">
                  <div className="flex items-center justify-between">
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Slug preview (auto):
                    </Text>
                    <code
                      style={{ fontSize: 12 }}
                      className="font-mono font-semibold px-2 py-0.5 rounded border bg-background"
                    >
                      {slugPreview}
                    </code>
                  </div>
                </div>
              </Space>
            </TabsContent>

            <TabsContent value="image" className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Text strong>Category Image</Text>
                  <p className="text-sm text-muted-foreground">
                    One image shown on the storefront category tile.
                  </p>
                </div>
                <Button type="button" variant="outline" onClick={() => imageInputRef.current?.click()}>
                  <Upload className="size-4 mr-2" />
                  {form.image ? "Replace" : "Add Image"}
                </Button>
              </div>
              <input
                ref={imageInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.gif,.webp"
                onChange={handleImageSelect}
                className="hidden"
              />
              {form.image ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  <AntCard
                    size="small"
                    className="overflow-hidden ring-2 ring-primary shadow-lg"
                    styles={{ body: { padding: 0 } }}
                    cover={
                      <AntImage
                        src={form.image.url}
                        alt="Category"
                        style={{ height: 160, width: "100%", objectFit: "cover" }}
                        preview={{ mask: "Preview" }}
                      />
                    }
                    actions={[
                      <AntButton
                        key="primary"
                        type="text"
                        icon={<StarFilled style={{ color: "#faad14" }} />}
                        style={{ width: "100%" }}
                        disabled
                      >
                        Primary
                      </AntButton>,
                      <AntButton
                        key="delete"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={(e) => {
                          e.preventDefault();
                          removeImage();
                        }}
                        style={{ width: "100%" }}
                      >
                        Remove
                      </AntButton>,
                    ]}
                  />
                </div>
              ) : (
                <div
                  className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer"
                  onClick={() => imageInputRef.current?.click()}
                >
                  <ImageIcon className="size-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-muted-foreground">No image uploaded yet</p>
                  <Button type="button" variant="link" onClick={() => imageInputRef.current?.click()}>
                    Click to upload
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    Not required. Used as the category tile on the storefront.
                  </p>
                </div>
              )}
              <div className="hidden">
                <StarOutlined />
              </div>
            </TabsContent>
          </Tabs>

          <Divider style={{ margin: "16px 0" }} />
          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setIsModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending || isUploading}
            >
              {(saveMutation.isPending || isUploading) && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              {isUploading
                ? "Uploading..."
                : editingId
                ? "Update Category"
                : isChild
                ? "Create Sub-category"
                : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export { CategoriesPage as CategoryManagement };
