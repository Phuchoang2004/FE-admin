import { ReactNode, useState } from "react";
import { Layout, Menu, Button, theme, Dropdown } from "antd";
import type { MenuProps } from "antd";
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { ThemeToggle } from "../shared/components";

const { Header, Sider, Content } = Layout;

export type MenuItem = Required<MenuProps>["items"][number];

interface DashboardLayoutProps {
  children: ReactNode;
  menuItems: MenuItem[];
  selectedKey: string;
  onMenuClick: (key: string) => void;
  logo: ReactNode;
  title: string;
  onProfileClick?: () => void;
  onLogout?: () => void;
  headerExtra?: ReactNode;
}

export function DashboardLayout({
  children,
  menuItems,
  selectedKey,
  onMenuClick,
  logo,
  title,
  onProfileClick,
  onLogout,
  headerExtra,
}: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { token } = theme.useToken();

  const userMenuItems: MenuProps["items"] = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "Profile",
      onClick: onProfileClick,
    },
    {
      type: "divider",
    },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Logout",
      danger: true,
      onClick: onLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        breakpoint="lg"
        collapsedWidth={80}
        onBreakpoint={(broken) => setCollapsed(broken)}
        style={{
          background: token.colorBgContainer,
          borderRight: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <div
          className="flex items-center gap-2 p-4 h-16 border-b"
          style={{ borderColor: token.colorBorderSecondary }}
        >
          {logo}
          {!collapsed && <span className="font-semibold truncate" style={{ color: token.colorText }}>{title}</span>}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => onMenuClick(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: "0 24px",
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            display: "flex",
            alignItems: "center",
            gap: "16px",
            height: 64,
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
          />
          <div className="flex-1" />
          {headerExtra}
          <ThemeToggle />
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={["click"]}>
            <Button type="text" icon={<UserOutlined />}>
              Profile
            </Button>
          </Dropdown>
        </Header>
        <Content
          style={{
            padding: 24,
            overflow: "auto",
            background: token.colorBgLayout,
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
