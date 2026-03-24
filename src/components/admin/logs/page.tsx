import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Info,
  XCircle,
  CheckCircle,
  Search,
  Filter,
  Download,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Badge } from "../../ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { ScrollArea } from "../../ui/scroll-area";

interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warning" | "error" | "success";
  service: string;
  message: string;
  details?: string;
  user?: string;
}

const logData: LogEntry[] = [
  {
    id: "1",
    timestamp: "2025-11-22T14:32:18Z",
    level: "info",
    service: "API Gateway",
    message: "User authentication successful",
    details: "User logged in from IP: 192.168.1.100",
    user: "john.doe@example.com",
  },
  {
    id: "2",
    timestamp: "2025-11-22T14:30:45Z",
    level: "error",
    service: "Payment Service",
    message: "Payment processing failed",
    details: "Gateway timeout after 30s. Transaction ID: TXN-12345",
  },
  {
    id: "3",
    timestamp: "2025-11-22T14:28:12Z",
    level: "warning",
    service: "Inventory Service",
    message: "Low stock alert triggered",
    details: "Product ID: PRD-456 - Current stock: 3 units",
  },
  {
    id: "4",
    timestamp: "2025-11-22T14:25:33Z",
    level: "success",
    service: "Order Service",
    message: "Order created successfully",
    details: "Order ID: ORD-2025-1234 - Total: $299.99",
    user: "jane.smith@example.com",
  },
  {
    id: "5",
    timestamp: "2025-11-22T14:22:09Z",
    level: "info",
    service: "Database",
    message: "Database backup completed",
    details: "Backup size: 2.4GB - Duration: 45s",
  },
  {
    id: "6",
    timestamp: "2025-11-22T14:18:56Z",
    level: "error",
    service: "Email Service",
    message: "Failed to send notification email",
    details: "SMTP connection refused. Recipient: customer@example.com",
  },
  {
    id: "7",
    timestamp: "2025-11-22T14:15:22Z",
    level: "warning",
    service: "API Gateway",
    message: "Rate limit exceeded",
    details: "IP: 203.0.113.45 - Requests: 1001/1000 in 1m",
  },
  {
    id: "8",
    timestamp: "2025-11-22T14:12:41Z",
    level: "info",
    service: "Cache Service",
    message: "Cache invalidation completed",
    details: "Keys invalidated: 234 - Duration: 1.2s",
  },
  {
    id: "9",
    timestamp: "2025-11-22T14:10:18Z",
    level: "success",
    service: "Product Service",
    message: "Product published successfully",
    details: "Product ID: PRD-789 - Seller: TechStore Inc",
    user: "seller@techstore.com",
  },
  {
    id: "10",
    timestamp: "2025-11-22T14:08:03Z",
    level: "error",
    service: "Search Service",
    message: "Elasticsearch connection lost",
    details: "Connection timeout after 10s. Cluster: prod-cluster-01",
  },
];

export function LogsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  const getLevelIcon = (level: LogEntry["level"]) => {
    switch (level) {
      case "info":
        return <Info className="size-4" />;
      case "warning":
        return <AlertTriangle className="size-4" />;
      case "error":
        return <XCircle className="size-4" />;
      case "success":
        return <CheckCircle className="size-4" />;
    }
  };

  const getLevelColor = (level: LogEntry["level"]) => {
    switch (level) {
      case "info":
        return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
      case "warning":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      case "error":
        return "bg-red-500/10 text-red-700 dark:text-red-400";
      case "success":
        return "bg-green-500/10 text-green-700 dark:text-green-400";
    }
  };

  const filteredLogs = logData.filter((log) => {
    const matchesSearch =
      log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details && log.details.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLevel = levelFilter === "all" || log.level === levelFilter;
    const matchesService = serviceFilter === "all" || log.service === serviceFilter;
    return matchesSearch && matchesLevel && matchesService;
  });

  const services = Array.from(new Set(logData.map((log) => log.service)));
  const infoCount = logData.filter((log) => log.level === "info").length;
  const warningCount = logData.filter((log) => log.level === "warning").length;
  const errorCount = logData.filter((log) => log.level === "error").length;
  const successCount = logData.filter((log) => log.level === "success").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2>System Logs</h2>
          <p className="text-muted-foreground">
            Monitor system activities and troubleshoot issues
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <RefreshCw className="size-4 mr-2" />
            Refresh
          </Button>
          <Button size="sm">
            <Download className="size-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Info Logs</p>
                <p className="text-2xl mt-1">{infoCount}</p>
              </div>
              <div className="size-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Info className="size-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-2xl mt-1">{warningCount}</p>
              </div>
              <div className="size-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
                <AlertTriangle className="size-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Errors</p>
                <p className="text-2xl mt-1">{errorCount}</p>
              </div>
              <div className="size-12 rounded-full bg-red-500/10 flex items-center justify-center">
                <XCircle className="size-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success</p>
                <p className="text-2xl mt-1">{successCount}</p>
              </div>
              <div className="size-12 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="size-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search logs by message, service, or details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-full lg:w-[150px]">
                <Filter className="size-4 mr-2" />
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
                <SelectItem value="success">Success</SelectItem>
              </SelectContent>
            </Select>
            <Select value={serviceFilter} onValueChange={setServiceFilter}>
              <SelectTrigger className="w-full lg:w-[180px]">
                <SelectValue placeholder="Service" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Services</SelectItem>
                {services.map((service) => (
                  <SelectItem key={service} value={service}>
                    {service}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-5" />
            Recent Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px]">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Timestamp</TableHead>
                    <TableHead className="w-[100px]">Level</TableHead>
                    <TableHead className="w-[150px]">Service</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead className="w-[200px]">User</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge className={getLevelColor(log.level)}>
                          <span className="flex items-center gap-1">
                            {getLevelIcon(log.level)}
                            {log.level.charAt(0).toUpperCase() + log.level.slice(1)}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell>{log.service}</TableCell>
                      <TableCell>
                        <div>
                          <p>{log.message}</p>
                          {log.details && (
                            <p className="text-sm text-muted-foreground mt-1">{log.details}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {log.user || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
