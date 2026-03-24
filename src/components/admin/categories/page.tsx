import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, EditOutlined, FolderAddOutlined, ReloadOutlined } from "@ant-design/icons";
import { toast } from "sonner";
import { Category, CategoryPayload, deleteCategory, fetchAllCategories, saveCategory } from "../../../lib/api";

const { Title, Text } = Typography;
const EMPTY_CATEGORY: CategoryPayload = { name: "", isCore: false, isActive: true };

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  const { data: categories = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: fetchAllCategories,
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: CategoryPayload }) => saveCategory(id, payload),
    onSuccess: () => {
      toast.success("Category saved successfully");
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      setOpen(false);
      setEditingId(null);
      form.resetFields();
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || "Unable to save category";
      toast.error(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: () => {
      toast.success("Category deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || "Unable to delete category";
      toast.error(message);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ categoryId, isActive }: { categoryId: number; isActive: boolean }) =>
      saveCategory(categoryId, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category status updated");
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || "Unable to update category status";
      toast.error(message);
    },
  });

  const handleCreate = () => {
    setEditingId(null);
    form.setFieldsValue(EMPTY_CATEGORY);
    setOpen(true);
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.categoryId);
    form.setFieldsValue({
      name: category.categoryName,
      parentCategoryId: category.parentCategoryId,
      description: category.description,
      imageUrl: category.imageUrl,
      displayOrder: category.displayOrder ?? 0,
      isCore: category.isCore,
      isActive: category.isActive,
    });
    setOpen(true);
  };

  const handleSubmit = (values: CategoryPayload) => {
    const payload: CategoryPayload = {
      name: values.name,
      parentCategoryId: values.parentCategoryId || undefined,
      description: values.description || undefined,
      imageUrl: values.imageUrl || undefined,
      displayOrder: values.displayOrder ?? 0,
      isCore: values.isCore ?? false,
      isActive: values.isActive ?? true,
    };
    saveMutation.mutate({ id: editingId ?? undefined, payload });
  };

  const columns: ColumnsType<Category> = [
    {
      title: "Name",
      dataIndex: "categoryName",
      key: "categoryName",
    },
    {
      title: "Slug",
      dataIndex: "slug",
      key: "slug",
      render: (slug) => <Text type="secondary">{slug || "-"}</Text>,
    },
    {
      title: "Parent",
      key: "parent",
      render: (_, record) =>
        record.parentCategoryId
          ? categories.find((c) => c.categoryId === record.parentCategoryId)?.categoryName || record.parentCategoryId
          : "-",
    },
    {
      title: "Core",
      dataIndex: "isCore",
      key: "isCore",
      render: (isCore: boolean) => isCore ? <Text type="success">Yes</Text> : <Text type="secondary">No</Text>,
    },
    {
      title: "Active",
      dataIndex: "isActive",
      key: "isActive",
      render: (isActive: boolean, record) => (
        <Switch
          checked={isActive}
          loading={toggleMutation.isPending}
          onChange={(checked) => toggleMutation.mutate({ categoryId: record.categoryId, isActive: checked })}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      render: (_, record) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm
            title="Delete category"
            description="Are you sure you want to delete this category?"
            onConfirm={() => deleteMutation.mutate(record.categoryId)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>Category Management</Title>
          <Text type="secondary">Admin CRUD for product categories</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Refresh
          </Button>
          <Button type="primary" icon={<FolderAddOutlined />} onClick={handleCreate}>
            Add Category
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          rowKey="categoryId"
          loading={isLoading}
          dataSource={categories}
          columns={columns}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          locale={{ emptyText: "No categories found" }}
        />
      </Card>

      <Modal
        title={editingId ? "Edit Category" : "Create Category"}
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} initialValues={EMPTY_CATEGORY}>
          <Form.Item
            name="name"
            label="Category Name"
            rules={[{ required: true, message: "Please enter category name" }]}
          >
            <Input placeholder="Electronics" />
          </Form.Item>

          <Form.Item name="parentCategoryId" label="Parent Category">
            <Select
              allowClear
              placeholder="Optional parent category"
              options={categories
                .filter((c) => c.categoryId !== editingId)
                .map((category) => ({ value: category.categoryId, label: category.categoryName }))}
            />
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Category description..." />
          </Form.Item>

          <Form.Item name="imageUrl" label="Image URL">
            <Input placeholder="https://..." />
          </Form.Item>

          <Form.Item name="displayOrder" label="Display Order">
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item name="isCore" label="Core Category" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Form.Item name="isActive" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saveMutation.isPending}>
                {editingId ? "Update" : "Create"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
