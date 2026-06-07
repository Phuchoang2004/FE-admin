import { useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ExternalLink,
  RefreshCw,
  AlertTriangle,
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
import { Pagination, paginateData } from "../../ui/pagination";
import { AdminStatusBadge } from "../../shared/components/admin-status";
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

const healthBorderColor = (s?: string) => {
  if (s === "healthy") return "#22c55e";
  if (s === "degraded") return "#f59e0b";
  return "#ef4444";
};

const statusText = (s?: string) => {
  if (s === "healthy")  return "text-green-700 dark:text-green-400";
  if (s === "degraded") return "text-yellow-700 dark:text-yellow-400";
  return "text-red-700 dark:text-red-400";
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
  const cls = `size-7 ${s === "healthy" ? "text-green-600" : s === "degraded" ? "text-yellow-600" : "text-red-600"}`;
  if (s === "healthy")  return <CheckCircle className={cls} />;
  if (s === "degraded") return <AlertTriangle className={cls} />;
  return <XCircle className={cls} />;
};

const serviceIconBg = (name: string) => {
  if (name === "database") return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
  if (name === "rabbitmq") return "bg-orange-500/10 text-orange-600 dark:text-orange-400";
  return "bg-violet-500/10 text-violet-600 dark:text-violet-400";
};

const serviceLabel = (name: string) => {
  if (name === "database") return "Database";
  if (name === "rabbitmq") return "RabbitMQ";
  if (name === "api") return "API";
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const serviceIcon = (name: string) => {
  if (name === "database") return <Database className="size-6" />;
  if (name === "rabbitmq") return <Wifi className="size-6" />;
  return <Server className="size-6" />;
};

function MonitoringSectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b pb-4">
      <div className="space-y-1">
        <CardTitle className="text-xl font-semibold">{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </CardHeader>
  );
}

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
  const [logLimit]                = useState(300);
  const [logPage, setLogPage]     = useState(1);
  const [logPageSize, setLogPageSize] = useState(25);

  const {
    data: health, isLoading: healthLoading, isFetching: healthFetching, isError: healthError, refetch: refetchHealth, dataUpdatedAt,
  } = useQuery({ queryKey: ["health"], queryFn: fetchHealth, refetchInterval: 30_000, retry: 1 });

  const {
    data: logsData, isLoading: logsLoading, isFetching: logsFetching, refetch: refetchLogs,
  } = useQuery({
    queryKey: ["logs", logLevel, logLimit],
    queryFn: () => fetchLogs(logLevel, logLimit),
    refetchInterval: 15_000,
    retry: 1,
  });

  const {
    data: queues = [], isLoading: queuesLoading, isFetching: queuesFetching, refetch: refetchQueues,
  } = useQuery({ queryKey: ["rabbit-queues"], queryFn: fetchQueues, refetchInterval: 15_000, retry: 1 });

  const anyFetching = healthFetching || logsFetching || queuesFetching;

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

  useEffect(() => {
    setLogPage(1);
  }, [logSearch, logLevel]);

  const safeLogPage = Math.min(
    logPage,
    Math.max(1, Math.ceil(filteredLogs.length / logPageSize) || 1),
  );
  const pagedLogs = paginateData(filteredLogs, safeLogPage, logPageSize);

  const counts = logsData?.counts ?? {};
  const errorCount = (counts["Error"] ?? 0) + (counts["Fatal"] ?? 0);

  return (
    <div className="space-y-6">

      {/* ── Status banner ──────────────────────────────────────────────── */}
      <Card
        className="border bg-background"
        style={{ borderLeftWidth: 4, borderLeftColor: healthBorderColor(health?.status) }}
      >
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted/50">
              {statusIcon(health?.status)}
            </span>
            <div>
              <p className={`text-lg font-semibold ${statusText(health?.status)}`}>
                System {healthLoading ? "checking…" : healthError ? "unreachable" : health?.status}
                {!healthLoading && !healthError && health && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">v{health.version}</span>
                )}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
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
            <Button onClick={handleRefreshAll} variant="outline" size="sm" disabled={anyFetching}>
              <RefreshCw className={`size-3.5 mr-1.5 ${anyFetching ? "animate-spin" : ""}`} /> Refresh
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
          <Card key={check.name} className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
              <CardTitle className="text-base font-semibold">{serviceLabel(check.name)}</CardTitle>
              <span className={`inline-flex size-10 items-center justify-center rounded-full ${serviceIconBg(check.name)}`}>
                {serviceIcon(check.name)}
              </span>
            </CardHeader>
            <CardContent className="p-6 pt-2 text-center">
              <div className="flex items-baseline justify-center gap-3">
                <span className={`text-3xl font-semibold capitalize ${statusText(check.status)}`}>
                  {check.status}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {check.durationMs.toFixed(1)} ms
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">{check.description}</p>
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
        <MonitoringSectionHeader
          title="Message Queue"
          description={
            <>
              RabbitMQ · auto-refreshes every 15 s · console login{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">guest</code> /{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">guest</code>
            </>
          }
          action={
            <a
              href="http://localhost:15672"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline font-semibold shrink-0"
            >
              Open Console <ExternalLink className="size-4" />
            </a>
          }
        />
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-muted/50 p-6 text-center">
              <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground font-semibold">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-blue-500/10">
                  <Activity className="size-5 text-blue-600" />
                </span>
                Pending messages
              </div>
              <p className="text-3xl font-semibold tabular-nums mt-3">
                {queuesLoading ? "…" : totalMessages.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border bg-muted/50 p-6 text-center">
              <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground font-semibold">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-green-500/10">
                  <CheckCircle className="size-5 text-green-600" />
                </span>
                Consumers
              </div>
              <p className="text-3xl font-semibold tabular-nums mt-3">
                {queuesLoading ? "…" : totalConsumers}
              </p>
            </div>
            <div className="rounded-lg border bg-muted/50 p-6 text-center">
              <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground font-semibold">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-purple-500/10">
                  <Wifi className="size-5 text-purple-600" />
                </span>
                Queues
              </div>
              <p className="text-3xl font-semibold tabular-nums mt-3">
                {queuesLoading ? "…" : queues.length}
              </p>
            </div>
          </div>

          {queuesLoading ? (
            <div className="py-10 text-center text-muted-foreground text-sm rounded-lg border border-dashed">
              <Loader2 className="size-5 mx-auto mb-2 animate-spin opacity-40" />
              Loading queues…
            </div>
          ) : queues.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground text-sm px-6 rounded-lg border border-dashed">
              <Wifi className="size-8 mx-auto mb-2 opacity-30" />
              <p className="font-medium text-foreground">No queue data available</p>
              <p className="text-xs mt-1">Cannot reach RabbitMQ Management API on port 15672.</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-sm font-semibold p-4">Queue</TableHead>
                    <TableHead className="text-center text-sm font-semibold p-4">Messages</TableHead>
                    <TableHead className="text-center text-sm font-semibold p-4">Consumers</TableHead>
                    <TableHead className="text-center text-sm font-semibold p-4">Status</TableHead>
                    <TableHead className="text-right text-sm font-semibold p-4">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {queues.map((q) => {
                    const st = q.consumers > 0 ? "healthy" : q.messages > 0 ? "degraded" : "idle";
                    return (
                      <TableRow key={q.name} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-mono text-base p-4">{q.name}</TableCell>
                        <TableCell className="text-center tabular-nums text-base p-4">{(q.messages ?? 0).toLocaleString()}</TableCell>
                        <TableCell className="text-center tabular-nums text-base p-4">{q.consumers ?? 0}</TableCell>
                        <TableCell className="text-center p-4">
                          <span className="inline-flex items-center justify-center gap-2 text-base font-semibold">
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
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── System Logs ─────────────────────────────────────────────────── */}
      <Card>
        <MonitoringSectionHeader
          title="System Logs"
          description="Live · last 300 entries · auto-refreshes every 15 s"
          action={
            errorCount > 0 ? (
              <Badge className="bg-red-500/10 text-red-700 dark:text-red-400 border font-semibold">
                <AlertTriangle className="size-4 mr-1" />
                {errorCount} error{errorCount !== 1 ? "s" : ""}
              </Badge>
            ) : undefined
          }
        />

        <CardContent className="space-y-6">
          {/* Inline log-level KPI strip — clickable for filter */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["Information", "Warning", "Error", "Fatal"] as const).map((lvl) => {
              const isSelected = logLevel === lvl;
              const colorClass =
                lvl === "Information" ? "text-blue-600 dark:text-blue-400"
                : lvl === "Warning" ? "text-yellow-600 dark:text-yellow-400"
                : "text-red-600 dark:text-red-400";
              return (
                <button
                  key={lvl}
                  className={`text-left rounded-lg border p-4 transition-all hover:bg-muted/50 ${
                    isSelected ? "ring-2 ring-primary border-primary/50" : ""
                  }`}
                  onClick={() => setLogLevel(isSelected ? "all" : lvl)}
                  aria-pressed={isSelected}
                >
                  <p className={`text-3xl font-semibold tabular-nums ${colorClass}`}>
                    {counts[lvl] ?? 0}
                  </p>
                  <p className="text-sm text-muted-foreground font-semibold mt-1">{levelLabel(lvl)}</p>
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
            <div className="overflow-y-auto h-[500px]">
              {logsLoading ? (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  <Loader2 className="size-5 mx-auto mb-2 animate-spin opacity-40" />
                  Loading logs…
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm px-6">
                  <Activity className="size-8 mx-auto mb-2 opacity-30" />
                  <p className="font-medium text-foreground">No log entries</p>
                  <p className="text-xs mt-1">Interact with the app to generate logs.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader className="sticky top-0 bg-background z-10">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[120px] text-sm font-semibold p-4">Time</TableHead>
                      <TableHead className="w-[90px] text-sm font-semibold p-4">Level</TableHead>
                      <TableHead className="text-sm font-semibold p-4">Message</TableHead>
                      <TableHead className="w-[180px] text-sm font-semibold p-4">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedLogs.map((log) => (
                      <TableRow key={log.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-mono text-sm text-muted-foreground whitespace-nowrap p-4">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </TableCell>
                        <TableCell className="p-4">
                          <AdminStatusBadge status={log.level.toLowerCase()} label={levelLabel(log.level)} />
                        </TableCell>
                        <TableCell className="text-base max-w-[420px] p-4">
                          <p className="truncate" title={log.message}>{log.message}</p>
                          {log.exception && (
                            <p className="text-sm text-red-600 dark:text-red-400 truncate mt-1 font-mono" title={log.exception}>
                              {log.exception.split("\n")[0]}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground font-mono truncate max-w-[180px] p-4" title={log.sourceContext ?? ""}>
                          {log.sourceContext?.split(".").pop() ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
            {filteredLogs.length > 0 && (
              <Pagination
                current={safeLogPage}
                pageSize={logPageSize}
                total={filteredLogs.length}
                onChange={(page, size) => {
                  setLogPage(page);
                  setLogPageSize(size);
                }}
                pageSizeOptions={[10, 25, 50, 100]}
                className="border-t"
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Grafana / Loki Section ────────────────────────────────────────────────────

// Grafana runs on host port 3003 (3000 buyer, 3001 admin, 3002 seller).
const GRAFANA_BASE = "http://localhost:3003";
const GRAFANA_DASHBOARD_URL = `${GRAFANA_BASE}/d/ecommerce-api-dashboard?orgId=1&refresh=30s&kiosk`;

function GrafanaSection() {
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeError, setIframeError] = useState(false);

  return (
    <Card>
      <MonitoringSectionHeader
        title="Grafana Dashboard"
        description={
          <>
            Loki-backed log analytics &amp; NFR metrics · served from{" "}
            <a href={GRAFANA_BASE} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              {GRAFANA_BASE}
            </a>
          </>
        }
        action={
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIframeKey((k) => k + 1);
                setIframeError(false);
              }}
            >
              <RefreshCw className="size-4 mr-2" /> Refresh
            </Button>
            <Button asChild size="sm">
              <a href={GRAFANA_BASE} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4 mr-2" /> Open Grafana
              </a>
            </Button>
          </div>
        }
      />
      <CardContent>
        {iframeError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <AlertTriangle className="size-8 text-muted-foreground" />
            <div>
              <p className="font-medium">Could not load Grafana</p>
              <p className="text-sm text-muted-foreground mt-1">
                Start the observability stack with{" "}
                <code className="font-mono bg-muted px-1 rounded">docker compose up</code> — Grafana
                will be available at{" "}
                <a
                  href={GRAFANA_BASE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-primary"
                >
                  {GRAFANA_BASE}
                </a>
                .
              </p>
            </div>
          </div>
        ) : (
          <iframe
            key={iframeKey}
            src={GRAFANA_DASHBOARD_URL}
            title="Grafana – ECommerce API Dashboard"
            className="w-full rounded-lg border-0"
            style={{ height: "75vh", minHeight: 640 }}
            onError={() => setIframeError(true)}
            allow="fullscreen"
          />
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function MonitoringPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold">System Monitoring</h2>
        <p className="text-base text-muted-foreground mt-1">
          Live health checks, message queue status, and application logs
        </p>
      </div>

      <HealthCheckTab />
      <GrafanaSection />
    </div>
  );
}
