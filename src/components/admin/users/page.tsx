import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Modal,
  Table,
  Avatar,
  Space,
  Button,
  Input,
  Select,
  Card,
  Form,
  Tag,
  Popconfirm,
  Row,
  Col,
  Typography,
} from "antd";
import {
  UserAddOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { toast } from "sonner";
import { deleteUser, fetchUsers, saveUser, User, UserPayload } from "../../../lib/api";
import { AdminStatusTag, getAdminStatusAntStyle } from "../../shared/components/admin-status";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";

const { Title, Text } = Typography;

// Role definitions - matching backend enum values
const ROLES = [
  { value: 0, label: "Buyer", status: "buyer" },
  { value: 1, label: "Seller", status: "seller" },
  { value: 2, label: "Admin", status: "admin" },
];

interface UserFormData extends UserPayload {
  roles?: number[];
}

const emptyUser: UserFormData = {
  email: "",
  username: "",
  password: "",
  firstName: "",
  lastName: "",
  phone: "",
  roles: [0], // Default to Buyer
};

export function UsersPage() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm();
  const [editing, setEditing] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Search and filter state
  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState<number | undefined>(undefined);

  const { data: usersData, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["users", currentPage, pageSize, searchText, roleFilter],
    queryFn: () => fetchUsers({ pageNumber: currentPage, pageSize }),
  });

  const users = usersData?.items ?? [];
  const totalCount = usersData?.totalCount ?? 0;

  // Client-side filtering (since backend may not support search params)
  const filteredUsers = users.filter((user) => {
    const matchesSearch = searchText
      ? user.username.toLowerCase().includes(searchText.toLowerCase()) ||
        user.email.toLowerCase().includes(searchText.toLowerCase()) ||
        user.firstName.toLowerCase().includes(searchText.toLowerCase()) ||
        user.lastName.toLowerCase().includes(searchText.toLowerCase())
      : true;
    const matchesRole = roleFilter !== undefined
      ? Array.isArray(user.roles) && user.roles.includes(roleFilter)
      : true;
    return matchesSearch && matchesRole;
  });

  const handleTableChange = (pagination: TablePaginationConfig) => {
    setCurrentPage(pagination.current ?? 1);
    setPageSize(pagination.pageSize ?? 10);
  };

  const mutation = useMutation({
    mutationFn: (payload: { id?: number; data: UserPayload }) =>
      saveUser(payload.id, payload.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      form.resetFields();
      setEditing(null);
      setIsModalOpen(false);
      toast.success("User saved successfully");
    },
    onError: () => toast.error("Unable to save user"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted successfully");
    },
    onError: () => toast.error("Unable to delete user"),
  });

  const handleSubmit = (values: UserFormData) => {
    // Include roles in the payload - backend will handle role assignment
    const userData: UserPayload = {
      email: values.email,
      username: values.username,
      password: values.password || undefined,
      firstName: values.firstName,
      lastName: values.lastName,
      phone: (values.phone ?? "").trim(),
      roles: values.roles && values.roles.length > 0 ? values.roles : undefined,
    };
    mutation.mutate({ id: editing ?? undefined, data: userData });
  };

  const handleEdit = (user: User) => {
    setEditing(user.userId);
    form.setFieldsValue({
      email: user.email,
      username: user.username,
      password: "",
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? "",
      roles: user.roles ?? [], // Use actual user roles
    });
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    setEditing(null);
    form.resetFields();
    // Default to buyer role for new users, but admin can change it
    form.setFieldsValue(emptyUser);
    setIsModalOpen(true);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setEditing(null);
    form.resetFields();
  };

  const handleSearch = (value: string) => {
    setSearchText(value);
    setCurrentPage(1);
  };

  const handleRoleFilterChange = (value: number | undefined) => {
    setRoleFilter(value);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearchText("");
    setRoleFilter(undefined);
    setCurrentPage(1);
  };

  const columns: ColumnsType<User> = [
    {
      title: "User",
      key: "user",
      render: (_, record) => (
        <Space>
          <Avatar style={{ backgroundColor: "#10b981" }} size={40}>
            {record.username?.charAt(0)?.toUpperCase() || "U"}
          </Avatar>
          <div>
            <Text strong>{record.username}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.firstName} {record.lastName}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
      render: (phone) => phone || "-",
    },
    {
      title: "Roles",
      key: "roles",
      render: (_, record) => (
        <Space>
          {(record.roles ?? [0]).map((role: number) => {
            const roleDef = ROLES.find((r) => r.value === role);
            return (
              <AdminStatusTag
                key={role}
                status={roleDef?.status ?? "neutral"}
                label={roleDef?.label ?? "Unknown"}
              />
            );
          })}
        </Space>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => (date ? new Date(date).toLocaleDateString() : "-"),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      width: 120,
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          />
          <Popconfirm
            title="Delete user"
            description="Are you sure you want to delete this user?"
            onConfirm={() => deleteMutation.mutate(record.userId)}
            okText="Yes"
            cancelText="No"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>User Management</Title>
          <Text type="secondary">Manage all platform users</Text>
        </Col>
        <Col>
          <Button type="primary" icon={<UserAddOutlined />} onClick={handleAdd}>
            Add User
          </Button>
        </Col>
      </Row>

      <Card>
        {/* Search and Filter Section */}
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col flex="auto">
            <Input.Search
              placeholder="Search by username, email, name..."
              allowClear
              enterButton={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onSearch={handleSearch}
            />
          </Col>
          <Col flex="200px">
            <Select
              placeholder="Filter by role"
              allowClear
              style={{ width: "100%" }}
              value={roleFilter}
              onChange={handleRoleFilterChange}
              options={ROLES.map((role) => ({
                value: role.value,
                label: role.label,
              }))}
            />
          </Col>
          <Col flex="none">
            <Space>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                Reset
              </Button>
              <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()} loading={isFetching}>
                Refresh
              </Button>
            </Space>
          </Col>
        </Row>

        <Table
          columns={columns}
          dataSource={filteredUsers}
          rowKey="userId"
          loading={isLoading}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: searchText ? filteredUsers.length : totalCount,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `Total ${total} users`,
            pageSizeOptions: [10, 20, 50, 100],
          }}
          onChange={handleTableChange}
          locale={{
            emptyText: "No users found",
          }}
        />
      </Card>

      <Modal
        title={editing ? "Edit User" : "Create User"}
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
        destroyOnClose
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={emptyUser}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="email"
                label="Email"
                rules={[
                  { required: true, message: "Please enter email" },
                  { type: "email", message: "Please enter a valid email" },
                ]}
              >
                <Input placeholder="user@example.com" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="username"
                label="Username"
                rules={[{ required: true, message: "Please enter username" }]}
              >
                <Input placeholder="username" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="firstName"
                label="First Name"
                rules={[{ required: true, message: "Please enter first name" }]}
              >
                <Input placeholder="John" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="lastName"
                label="Last Name"
                rules={[{ required: true, message: "Please enter last name" }]}
              >
                <Input placeholder="Doe" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="phone"
            label="Phone"
            rules={[
              { required: true, message: "Please enter phone number" },
              { whitespace: true, message: "Phone number cannot be empty" },
            ]}
          >
            <Input placeholder="Phone number" />
          </Form.Item>

          {!editing && (
            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: "Please enter password" }]}
            >
              <Input.Password placeholder="Password" />
            </Form.Item>
          )}

          <Form.Item
            name="roles"
            label="Roles"
            tooltip="Select one or more roles for the user. If no roles are selected during creation, Buyer role will be assigned by default."
          >
            <Select
              mode="multiple"
              placeholder="Select roles"
              options={ROLES.map((role) => ({
                value: role.value,
                label: role.label,
              }))}
              tagRender={(props) => {
                const { label, value, closable, onClose } = props;
                const role = ROLES.find((r) => r.value === value);
                return (
                  <Tag
                    closable={closable}
                    onClose={onClose}
                    style={{
                      ...getAdminStatusAntStyle(role?.status ?? "neutral"),
                      marginRight: 3,
                      maxWidth: 90,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {label}
                  </Tag>
                );
              }}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={handleCancel}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={mutation.isPending}>
                {editing ? "Update" : "Create"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
