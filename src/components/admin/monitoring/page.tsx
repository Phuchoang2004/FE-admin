import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
  Activity,
  Database,
  Server,
  Wifi,
  Clock,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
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
import { api } from "../../../lib/api/client";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ServiceCheck {
  name: string;
  status: "healthy" | "degraded" | "unhealthy";
  durationMs: number;
  description: string;
  error?: string | null;
}

interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  totalDurationMs: number;
  timestamp: string;
  version: string;
  checks: ServiceCheck[];
}

interface LogEntry {
  id: string;
  timestamp: string;
  level: string;
  message: string;
  exception?: string | null;
  sourceContext?: string | null;
}

interface LogsResponse {
  total: number;
  counts: Record<string, number>;
  entries: LogEntry[];
}

interface RabbitQueue {
  name: string;
  messages: number;
  consumers: number;
}

// ── Fetch helpers ─────────────────────────────────────────────────────────────

const fetchHealth = async (): Promise<HealthStatus> => {
  const res = await api.get<HealthStatus>("/health");
  return res.data;
};

const fetchLogs = async (level: string, limit: number): Promise<LogsResponse> => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (level && level !== "all") params.set("level", level);
  const res = await api.get<LogsResponse>(`/logs?${params}`);
  return res.data;
};

// Hits the backend proxy (`/api/health/rabbitmq/queues`) instead of calling
// http://localhost:15672 directly — the management UI doesn't send CORS headers.
const fetchQueues = async (): Promise<RabbitQueue[]> => {
  try {
    const res = await api.get<unknown>("/health/rabbitmq/queues");
    if (Array.isArray(res.data)) return res.data as RabbitQueue[];
    return [];
  } catch {
    return [];
  }
};

// ── Shared helpers ────────────────────────────────────────────────────────────

const statusBg = (s?: string) => {
  if (s === "healthy")  return "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200/60 dark:border-emerald-900/60";
  if (s === "degraded") return "bg-amber-50 dark:bg-amber-950/30 border-amber-200/60 dark:border-amber-900/60";
  return "bg-rose-50 dark:bg-rose-950/30 border-rose-200/60 dark:border-rose-900/60";
};

const statusText = (s?: string) => {
  if (s === "healthy")  return "text-emerald-700 dark:text-emerald-400";
  if (s === "degraded") return "text-amber-700 dark:text-amber-400";
  return "text-rose-700 dark:text-rose-400";
};

const statusAccent = (s?: string) => {
  if (s === "healthy")  return "bg-emerald-500";
  if (s === "degraded") return "bg-amber-500";
  return "bg-rose-500";
};

const statusDot = (s?: string) => (
  <span className={`inline-block size-2 rounded-full ${statusAccent(s)} ring-2 ring-offset-1 ring-offset-background ${
    s === "healthy" ? "ring-emerald-500/30" : s === "degraded" ? "ring-amber-500/30" : "ring-rose-500/30"
  }`} />
);

const statusIcon = (s?: string) => {
  const cls = `size-5 ${s === "healthy" ? "text-emerald-600" : s === "degraded" ? "text-amber-600" : "text-rose-600"}`;
  if (s === "healthy")  return <CheckCircle className={cls} />;
  if (s === "degraded") return <AlertTriangle className={cls} />;
  return <XCircle className={cls} />;
};

const serviceIconBg = (name: string) => {
  if (name === "database") return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
  if (name === "rabbitmq") return "bg-orange-500/10 text-orange-600 dark:text-orange-400";
  return "bg-violet-500/10 text-violet-600 dark:text-violet-400";
};

const serviceIcon = (name: string) => {
  if (name === "database") return <Database className="size-5" />;
  if (name === "rabbitmq") return <Wifi className="size-5" />;
  return <Server className="size-5" />;
};

const levelColor = (level: string) => {
  const l = level.toLowerCase();
  if (l === "error" || l === "fatal") return "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20";
  if (l === "warning")                return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20";
  if (l === "information")            return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20";
  return "bg-muted text-muted-foreground border-border";
};

const levelLabel = (level: string) => {
  const l = level.toLowerCase();
  if (l === "information") return "Info";
  if (l === "warning")     return "Warn";
  if (l === "error")       return "Error";
  if (l === "fatal")       return "Fatal";
  return level;
};

// ── Health Check Tab (unified) ────────────────────────────────────────────────

function HealthCheckTab() {
  const [logLevel, setLogLevel]   = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [logLimit]                = useState(100);

  const {
    data: health, isLoading: healthLoading, isError: healthError, refetch: refetchHealth, dataUpdatedAt,
  } = useQuery({ queryKey: ["health"], queryFn: fetchHealth, refetchInterval: 30_000, retry: 1 });

  const {
    data: logsData, isLoading: logsLoading, refetch: refetchLogs,
  } = useQuery({
    queryKey: ["logs", logLevel, logLimit],
    queryFn: () => fetchLogs(logLevel, logLimit),
    refetchInterval: 15_000,
    retry: 1,
  });

  const {
    data: queues = [], isLoading: queuesLoading, refetch: refetchQueues,
  } = useQuery({ queryKey: ["rabbit-queues"], queryFn: fetchQueues, refetchInterval: 15_000, retry: 1 });

  const handleRefreshAll = () => {
    refetchHealth();
    refetchLogs();
    refetchQueues();
  };

  const lastUpdated = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : "—";

  const totalMessages  = queues.reduce((a, q) => a + (q.messages ?? 0), 0);
  const totalConsumers = queues.reduce((a, q) => a + (q.consumers ?? 0), 0);

  const filteredLogs = (logsData?.entries ?? []).filter((l) => {
    if (!logSearch) return true;
    const q = logSearch.toLowerCase();
    return l.message.toLowerCase().includes(q) || (l.sourceContext ?? "").toLowerCase().includes(q);
  });

  const counts = logsData?.counts ?? {};
  const errorCount = (counts["Error"] ?? 0) + (counts["Fatal"] ?? 0);

  return (
    <div className="space-y-6">

      {/* ── Status banner ──────────────────────────────────────────────── */}
      <Card className={`${statusBg(health?.status)}`}>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {statusIcon(health?.status)}
            <div>
              <p className={`text-sm font-semibold ${statusText(health?.status)}`}>
                System {healthLoading ? "checking…" : healthError ? "unreachable" : health?.status}
                {!healthLoading && !healthError && health && (
                  <span className="ml-2 text-xs font-normal opacity-70">v{health.version}</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {healthLoading
                  ? "Running health checks…"
                  : healthError
                  ? "Could not reach the backend API"
                  : `All services responded in ${health?.totalDurationMs?.toFixed(0)} ms`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="size-3" /> {lastUpdated}
            </span>
            <Button onClick={handleRefreshAll} variant="outline" size="sm">
              <RefreshCw className="size-3.5 mr-1.5" /> Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Service cards (KPI style, matches dashboard) ───────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {healthLoading && [1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-muted rounded w-24 animate-pulse" />
              <div className="size-4 bg-muted rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-7 bg-muted rounded w-20 animate-pulse mb-2" />
              <div className="h-3 bg-muted rounded w-32 animate-pulse" />
            </CardContent>
          </Card>
        ))}
        {!healthLoading && health?.checks.map((check) => (
          <Card key={check.name}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium capitalize">{check.name}</CardTitle>
              <span className={serviceIconBg(check.name).split(" ").filter(c => c.startsWith("text-")).join(" ")}>
                {serviceIcon(check.name)}
              </span>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-bold capitalize ${statusText(check.status)}`}>
                  {check.status}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {check.durationMs.toFixed(1)} ms
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{check.description}</p>
              {check.error && (
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 truncate" title={check.error}>
                  {check.error}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
        {healthError && !healthLoading && (
          <Card className="sm:col-span-2 lg:col-span-3 border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20">
            <CardContent className="p-4 flex items-center gap-3">
              <XCircle className="size-5 text-rose-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">Cannot reach the backend API</p>
                <p className="text-xs text-muted-foreground">Make sure Docker is running on port 8080.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Message Queue ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle>Message Queue</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">RabbitMQ · auto-refreshes every 15 s</p>
          </div>
          <a
            href="http://localhost:15672"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
          >
            Open Console <ExternalLink className="size-3" />
          </a>
        </CardHeader>
        <CardContent className="p-0">
          {/* Inline KPI strip */}
          <div className="grid grid-cols-3 border-y divide-x">
            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Activity className="size-3.5 text-blue-600" /> Pending
              </div>
              <p className="text-xl font-bold tabular-nums mt-1">
                {queuesLoading ? "…" : totalMessages.toLocaleString()}
              </p>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <CheckCircle className="size-3.5 text-emerald-600" /> Consumers
              </div>
              <p className="text-xl font-bold tabular-nums mt-1">
                {queuesLoading ? "…" : totalConsumers}
              </p>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Wifi className="size-3.5 text-violet-600" /> Queues
              </div>
              <p className="text-xl font-bold tabular-nums mt-1">
                {queuesLoading ? "…" : queues.length}
              </p>
            </div>
          </div>

          {queuesLoading ? (
            <div className="py-10 text-center text-muted-foreground text-sm">
              <Loader2 className="size-5 mx-auto mb-2 animate-spin opacity-40" />
              Loading queues…
            </div>
          ) : queues.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground text-sm px-6">
              <Wifi className="size-8 mx-auto mb-2 opacity-30" />
              <p className="font-medium text-foreground">No queue data available</p>
              <p className="text-xs mt-1">Cannot reach RabbitMQ Management API on port 15672.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Queue</TableHead>
                  <TableHead>Messages</TableHead>
                  <TableHead>Consumers</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queues.map((q) => {
                  const st = q.consumers > 0 ? "healthy" : q.messages > 0 ? "degraded" : "idle";
                  return (
                    <TableRow key={q.name} className="hover:bg-muted/40 transition-colors">
                      <TableCell className="font-mono text-sm py-2.5">{q.name}</TableCell>
                      <TableCell className="tabular-nums text-sm">{(q.messages ?? 0).toLocaleString()}</TableCell>
                      <TableCell className="tabular-nums text-sm">{q.consumers ?? 0}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-sm">
                          {statusDot(st === "idle" ? "healthy" : st)}
                          <span className="capitalize">{st}</span>
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <a
                          href={`http://localhost:15672/#/queues/%2F/${encodeURIComponent(q.name)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          View <ExternalLink className="size-3" />
                        </a>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* ── System Logs ─────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle>System Logs</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Live · last 300 entries · auto-refreshes every 15 s</p>
          </div>
          {errorCount > 0 && (
            <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20 font-medium">
              <AlertTriangle className="size-3 mr-1" />
              {errorCount} error{errorCount !== 1 ? "s" : ""}
            </Badge>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Inline log-level KPI strip — clickable for filter */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(["Information", "Warning", "Error", "Fatal"] as const).map((lvl) => {
              const isSelected = logLevel === lvl;
              const colorClass =
                lvl === "Information" ? "text-blue-600 dark:text-blue-400"
                : lvl === "Warning" ? "text-amber-600 dark:text-amber-400"
                : "text-rose-600 dark:text-rose-400";
              return (
                <button
                  key={lvl}
                  className={`text-left rounded-lg border p-3 transition-all hover:bg-muted/50 ${
                    isSelected ? "ring-2 ring-primary border-primary/50" : ""
                  }`}
                  onClick={() => setLogLevel(isSelected ? "all" : lvl)}
                  aria-pressed={isSelected}
                >
                  <p className={`text-xl font-bold tabular-nums ${colorClass}`}>
                    {counts[lvl] ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium mt-0.5">{levelLabel(lvl)}</p>
                </button>
              );
            })}
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search messages or source…"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="pl-9"
                aria-label="Search logs"
              />
            </div>
            <Select value={logLevel} onValueChange={setLogLevel}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <Filter className="size-4 mr-2" />
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="Information">Information</SelectItem>
                <SelectItem value="Warning">Warning</SelectItem>
                <SelectItem value="Error">Error</SelectItem>
                <SelectItem value="Fatal">Fatal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Log table */}
          <div className="rounded-md border">
            <ScrollArea className="h-[420px]">
              {logsLoading ? (
                <div className="py-10 text-center text-muted-foreground text-sm">
                  <Loader2 className="size-5 mx-auto mb-2 animate-spin opacity-40" />
                  Loading logs…
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-sm px-6">
                  <Activity className="size-8 mx-auto mb-2 opacity-30" />
                  <p className="font-medium text-foreground">No log entries</p>
                  <p className="text-xs mt-1">Interact with the app to generate logs.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader className="sticky top-0 bg-background z-10">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[110px]">Time</TableHead>
                      <TableHead className="w-[80px]">Level</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead className="w-[160px]">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map((log) => (
                      <TableRow key={log.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap py-2">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-xs font-medium border ${levelColor(log.level)}`}>
                            {levelLabel(log.level)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-[420px]">
                          <p className="truncate" title={log.message}>{log.message}</p>
                          {log.exception && (
                            <p className="text-xs text-rose-600 dark:text-rose-400 truncate mt-0.5 font-mono" title={log.exception}>
                              {log.exception.split("\n")[0]}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono truncate max-w-[160px]" title={log.sourceContext ?? ""}>
                          {log.sourceContext?.split(".").pop() ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </ScrollArea>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Grafana Section ───────────────────────────────────────────────────────────

const GRAFANA_BASE = "http://localhost:3000";
const DASHBOARD_URL = `${GRAFANA_BASE}/d/ecommerce-api-dashboard?orgId=1&refresh=30s&kiosk=tv`;

const quickLinks = [
  { label: "ECommerce API Dashboard", href: `${GRAFANA_BASE}/d/ecommerce-api-dashboard`, description: "Log rate, errors, HTTP requests" },
  { label: "Log Explorer", href: `${GRAFANA_BASE}/explore`, description: "Run ad-hoc LogQL queries" },
  { label: "Grafana Home", href: GRAFANA_BASE, description: "All dashboards & settings" },
];

function GrafanaSection() {
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeError, setIframeError] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setIframeKey((k) => k + 1); setIframeError(false); }}
        >
          <RefreshCw className="size-4 mr-2" /> Refresh
        </Button>
        <Button asChild size="sm">
          <a href={GRAFANA_BASE} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4 mr-2" /> Open Grafana
          </a>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {quickLinks.map((link) => (
          <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer"
            className="flex items-start gap-3 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors group">
            <BarChart3 className="size-5 mt-0.5 text-primary shrink-0" />
            <div className="min-w-0">
              <p className="font-medium text-sm group-hover:text-primary transition-colors truncate">{link.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{link.description}</p>
            </div>
            <ExternalLink className="size-3.5 mt-0.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
          </a>
        ))}
      </div>

      <div className="flex items-start gap-3 p-3 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30 text-sm">
        <Info className="size-4 mt-0.5 text-blue-500 shrink-0" />
        <p className="text-blue-700 dark:text-blue-300">
          Grafana credentials: <strong>admin / admin</strong>. Make sure the Docker stack is running with{" "}
          <code className="font-mono bg-blue-100 dark:bg-blue-900 px-1 rounded">docker compose up</code>.
        </p>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-medium text-sm">ECommerce API Dashboard</span>
          <a href={`${GRAFANA_BASE}/d/ecommerce-api-dashboard`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <ExternalLink className="size-3.5" /> Open in Grafana
          </a>
        </div>
        {iframeError ? (
          <div className="flex flex-col items-center justify-center gap-4 py-20 text-center px-8">
            <AlertTriangle className="size-8 text-muted-foreground" />
            <div>
              <p className="font-medium">Could not load Grafana</p>
              <p className="text-sm text-muted-foreground mt-1">Make sure the Docker stack is running and Grafana is available at{" "}
                <a href={GRAFANA_BASE} target="_blank" rel="noopener noreferrer" className="underline text-primary">{GRAFANA_BASE}</a>
              </p>
            </div>
          </div>
        ) : (
          <iframe key={iframeKey} src={DASHBOARD_URL} title="Grafana – ECommerce API Dashboard"
            className="w-full border-0" style={{ height: "75vh", minHeight: 600 }}
            onError={() => setIframeError(true)} allow="fullscreen" />
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function MonitoringPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">System Monitoring</h2>
        <p className="text-muted-foreground">
          Live health checks, message queue status, and application logs
        </p>
      </div>

      <Tabs defaultValue="health" className="space-y-4">
        <TabsList>
          <TabsTrigger value="health">Health Check</TabsTrigger>
          <TabsTrigger value="grafana">Grafana Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="health">
          <HealthCheckTab />
        </TabsContent>

        <TabsContent value="grafana">
          <GrafanaSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
