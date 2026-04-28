import { useState } from "react";
import {
  ExternalLink,
  RefreshCw,
  BarChart3,
  AlertTriangle,
  Info,
  XCircle,
  CheckCircle,
  Search,
  Filter,
  Download,
  Activity,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Badge } from "../../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../ui/dialog";
import { Textarea } from "../../ui/textarea";

// ==================== Grafana Section ====================

const GRAFANA_BASE = "http://localhost:3000";
const DASHBOARD_URL = `${GRAFANA_BASE}/d/ecommerce-api-dashboard?orgId=1&refresh=30s&kiosk=tv`;

const quickLinks = [
  {
    label: "ECommerce API Dashboard",
    href: `${GRAFANA_BASE}/d/ecommerce-api-dashboard`,
    description: "Log rate, errors, HTTP requests",
  },
  {
    label: "Log Explorer",
    href: `${GRAFANA_BASE}/explore`,
    description: "Run ad-hoc LogQL queries",
  },
  {
    label: "Grafana Home",
    href: GRAFANA_BASE,
    description: "All dashboards & settings",
  },
];

function GrafanaSection() {
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeError, setIframeError] = useState(false);

  const handleRefresh = () => {
    setIframeKey((k) => k + 1);
    setIframeError(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md border text-sm font-medium hover:bg-muted transition-colors"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
          <a
            href={GRAFANA_BASE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <ExternalLink className="size-4" />
            Open Grafana
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {quickLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors group"
          >
            <BarChart3 className="size-5 mt-0.5 text-primary shrink-0" />
            <div className="min-w-0">
              <p className="font-medium text-sm group-hover:text-primary transition-colors truncate">
                {link.label}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{link.description}</p>
            </div>
            <ExternalLink className="size-3.5 mt-0.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
          </a>
        ))}
      </div>

      <div className="flex items-start gap-3 p-3 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30 text-sm">
        <Info className="size-4 mt-0.5 text-blue-500 shrink-0" />
        <p className="text-blue-700 dark:text-blue-300">
          Grafana credentials: <strong>admin / admin</strong>. Make sure the Docker stack is running
          with <code className="font-mono bg-blue-100 dark:bg-blue-900 px-1 rounded">docker compose up</code>.
        </p>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-medium text-sm">ECommerce API Dashboard</span>
          <a
            href={`${GRAFANA_BASE}/d/ecommerce-api-dashboard`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ExternalLink className="size-3.5" />
            Open in Grafana
          </a>
        </div>

        {iframeError ? (
          <div className="flex flex-col items-center justify-center gap-4 py-20 text-center px-8">
            <div className="rounded-full bg-muted p-4">
              <AlertTriangle className="size-8 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">Could not load Grafana</p>
              <p className="text-sm text-muted-foreground mt-1">
                Make sure the Docker stack is running and Grafana is available at{" "}
                <a href={GRAFANA_BASE} target="_blank" rel="noopener noreferrer" className="underline text-primary">
                  {GRAFANA_BASE}
                </a>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleRefresh}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md border text-sm font-medium hover:bg-muted transition-colors"
              >
                <RefreshCw className="size-4" />
                Try again
              </button>
              <a
                href={GRAFANA_BASE}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                <ExternalLink className="size-4" />
                Open Grafana directly
              </a>
            </div>
          </div>
        ) : (
          <iframe
            key={iframeKey}
            src={DASHBOARD_URL}
            title="Grafana – ECommerce API Dashboard"
            className="w-full border-0"
            style={{ height: "75vh", minHeight: 600 }}
            onError={() => setIframeError(true)}
            allow="fullscreen"
          />
        )}
      </div>
    </div>
  );
}

// ==================== Logs Section ====================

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
  { id: "1", timestamp: "2025-11-22T14:32:18Z", level: "info", service: "API Gateway", message: "User authentication successful", details: "User logged in from IP: 192.168.1.100", user: "john.doe@example.com" },
  { id: "2", timestamp: "2025-11-22T14:30:45Z", level: "error", service: "Payment Service", message: "Payment processing failed", details: "Gateway timeout after 30s. Transaction ID: TXN-12345" },
  { id: "3", timestamp: "2025-11-22T14:28:12Z", level: "warning", service: "Inventory Service", message: "Low stock alert triggered", details: "Product ID: PRD-456 - Current stock: 3 units" },
  { id: "4", timestamp: "2025-11-22T14:25:33Z", level: "success", service: "Order Service", message: "Order created successfully", details: "Order ID: ORD-2025-1234 - Total: $299.99", user: "jane.smith@example.com" },
  { id: "5", timestamp: "2025-11-22T14:22:09Z", level: "info", service: "Database", message: "Database backup completed", details: "Backup size: 2.4GB - Duration: 45s" },
  { id: "6", timestamp: "2025-11-22T14:18:56Z", level: "error", service: "Email Service", message: "Failed to send notification email", details: "SMTP connection refused. Recipient: customer@example.com" },
  { id: "7", timestamp: "2025-11-22T14:15:22Z", level: "warning", service: "API Gateway", message: "Rate limit exceeded", details: "IP: 203.0.113.45 - Requests: 1001/1000 in 1m" },
  { id: "8", timestamp: "2025-11-22T14:12:41Z", level: "info", service: "Cache Service", message: "Cache invalidation completed", details: "Keys invalidated: 234 - Duration: 1.2s" },
  { id: "9", timestamp: "2025-11-22T14:10:18Z", level: "success", service: "Product Service", message: "Product published successfully", details: "Product ID: PRD-789 - Seller: TechStore Inc", user: "seller@techstore.com" },
  { id: "10", timestamp: "2025-11-22T14:08:03Z", level: "error", service: "Search Service", message: "Elasticsearch connection lost", details: "Connection timeout after 10s. Cluster: prod-cluster-01" },
];

function LogsSection() {
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  const getLevelIcon = (level: LogEntry["level"]) => {
    switch (level) {
      case "info": return <Info className="size-4" />;
      case "warning": return <AlertTriangle className="size-4" />;
      case "error": return <XCircle className="size-4" />;
      case "success": return <CheckCircle className="size-4" />;
    }
  };

  const getLevelColor = (level: LogEntry["level"]) => {
    switch (level) {
      case "info": return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
      case "warning": return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      case "error": return "bg-red-500/10 text-red-700 dark:text-red-400";
      case "success": return "bg-green-500/10 text-green-700 dark:text-green-400";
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-4">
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
                  <SelectItem key={service} value={service}>{service}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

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

// ==================== Queue Section ====================

const queues = [
  { name: "order_processing", messages: 234, consumers: 5, rate: 45, dlq: 3, status: "healthy" },
  { name: "email_notifications", messages: 1245, consumers: 3, rate: 120, dlq: 12, status: "healthy" },
  { name: "image_processing", messages: 56, consumers: 2, rate: 8, dlq: 1, status: "healthy" },
  { name: "payment_verification", messages: 789, consumers: 1, rate: 15, dlq: 45, status: "warning" },
];

const failedMessages = [
  { id: "MSG-001", queue: "payment_verification", payload: '{"orderId": "ORD-12345", "amount": 299.99}', error: "Connection timeout", timestamp: "2024-11-22 15:30:00", retries: 3 },
  { id: "MSG-002", queue: "email_notifications", payload: '{"userId": "USR-456", "template": "order_confirmation"}', error: "Invalid email format", timestamp: "2024-11-22 15:28:00", retries: 1 },
  { id: "MSG-003", queue: "order_processing", payload: '{"orderId": "ORD-67890", "items": [...]}', error: "Database connection lost", timestamp: "2024-11-22 15:25:00", retries: 5 },
];

function QueueSection() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Activity className="size-5 text-primary" />
              <div>
                <div className="text-2xl">2,324</div>
                <p className="text-xs text-muted-foreground">Total Messages</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="size-5 text-green-600" />
              <div>
                <div className="text-2xl">11</div>
                <p className="text-xs text-muted-foreground">Active Consumers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <RefreshCw className="size-5 text-blue-600" />
              <div>
                <div className="text-2xl">188/s</div>
                <p className="text-xs text-muted-foreground">Processing Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-red-600" />
              <div>
                <div className="text-2xl">61</div>
                <p className="text-xs text-muted-foreground">Dead Letter Queue</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Queue Overview</CardTitle>
          <CardDescription>Real-time queue metrics and consumer status</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Queue Name</TableHead>
                <TableHead>Messages</TableHead>
                <TableHead>Consumers</TableHead>
                <TableHead>Rate (msg/s)</TableHead>
                <TableHead>DLQ</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queues.map((queue) => (
                <TableRow key={queue.name}>
                  <TableCell className="font-mono">{queue.name}</TableCell>
                  <TableCell>{queue.messages.toLocaleString()}</TableCell>
                  <TableCell>{queue.consumers}</TableCell>
                  <TableCell>{queue.rate}</TableCell>
                  <TableCell>
                    <Badge variant={queue.dlq > 10 ? "destructive" : "secondary"}>{queue.dlq}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={queue.status === "healthy" ? "default" : "destructive"}
                      className={queue.status === "healthy" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" : ""}
                    >
                      {queue.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">View Details</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Dead Letter Queue</CardTitle>
              <CardDescription>Failed messages requiring attention</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              <RefreshCw className="size-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Message ID</TableHead>
                <TableHead>Queue</TableHead>
                <TableHead>Error</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Retries</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {failedMessages.map((message) => (
                <TableRow key={message.id}>
                  <TableCell className="font-mono">{message.id}</TableCell>
                  <TableCell>{message.queue}</TableCell>
                  <TableCell className="max-w-xs truncate text-destructive">{message.error}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{message.timestamp}</TableCell>
                  <TableCell><Badge variant="outline">{message.retries}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <RefreshCw className="size-4 mr-2" />
                            Reprocess
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Reprocess Message</DialogTitle>
                            <DialogDescription>Review and reprocess this failed message</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm">Message ID</label>
                              <p className="font-mono text-sm text-muted-foreground">{message.id}</p>
                            </div>
                            <div>
                              <label className="text-sm">Error</label>
                              <p className="text-sm text-destructive">{message.error}</p>
                            </div>
                            <div>
                              <label className="text-sm">Payload</label>
                              <Textarea value={message.payload} className="font-mono text-xs" rows={4} readOnly />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline">Cancel</Button>
                            <Button><RefreshCw className="size-4 mr-2" />Reprocess Message</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                      <Button variant="ghost" size="sm"><Trash2 className="size-4 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Consumer Health</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p>order_processing</p>
                <p className="text-sm text-muted-foreground">5 consumers active</p>
              </div>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">Healthy</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>email_notifications</p>
                <p className="text-sm text-muted-foreground">3 consumers active</p>
              </div>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">Healthy</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>payment_verification</p>
                <p className="text-sm text-muted-foreground">1 consumer active</p>
              </div>
              <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">Degraded</Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Connection Status</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p>RabbitMQ Server</p>
                <p className="text-sm text-muted-foreground">rabbitmq.prod.local:5672</p>
              </div>
              <CheckCircle className="size-5 text-green-600" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>Management Plugin</p>
                <p className="text-sm text-muted-foreground">Port 15672</p>
              </div>
              <CheckCircle className="size-5 text-green-600" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>Erlang VM</p>
                <p className="text-sm text-muted-foreground">Version 24.3</p>
              </div>
              <CheckCircle className="size-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ==================== Main Monitoring Page ====================

export function MonitoringPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Monitoring</h1>
        <p className="text-muted-foreground mt-1">
          Real-time application monitoring, logs, and message queue management
        </p>
      </div>

      <Tabs defaultValue="grafana" className="space-y-6">
        <TabsList>
          <TabsTrigger value="grafana">Grafana Dashboard</TabsTrigger>
          <TabsTrigger value="logs">System Logs</TabsTrigger>
          <TabsTrigger value="queue">Message Queue</TabsTrigger>
        </TabsList>

        <TabsContent value="grafana">
          <GrafanaSection />
        </TabsContent>

        <TabsContent value="logs">
          <LogsSection />
        </TabsContent>

        <TabsContent value="queue">
          <QueueSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
