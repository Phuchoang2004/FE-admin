import { ReactNode } from "react";
import { Layout, theme } from "antd";
import { ChevronLeft } from "lucide-react";
import { Button } from "../ui/button";
import { ThemeToggle } from "../shared/components";

interface ProfileLayoutProps {
  children: ReactNode;
  logo: ReactNode;
  title: string;
  onBack: () => void;
}

export function ProfileLayout({ children, logo, title, onBack }: ProfileLayoutProps) {
  const { token } = theme.useToken();

  return (
    <Layout style={{ minHeight: "100vh", background: token.colorBgLayout }}>
      <Layout.Header
        style={{
          padding: "0 16px",
          background: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          display: "flex",
          alignItems: "center",
          gap: "16px",
          height: 64,
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ChevronLeft className="size-5" />
        </Button>
        <div className="flex items-center gap-2">
          {logo}
          <span className="font-semibold hidden sm:inline text-foreground">{title}</span>
        </div>
        <div className="flex-1" />
        <ThemeToggle />
      </Layout.Header>
      <Layout.Content style={{ padding: "24px 16px" }}>
        <div className="max-w-6xl mx-auto">{children}</div>
      </Layout.Content>
    </Layout>
  );
}
