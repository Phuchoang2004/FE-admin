import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Info,
  XCircle,
  CheckCircle,
  Search,
  Filter,
  RefreshCw,
  Loader2,
  AlertCircle,
  Bug,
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
import { getLogs, type LogEntry } from "../../../lib/api/logs";

// Serilog level names → our display tier
type DisplayLevel = "info" | "warning" | "error" | "debug";

function toDisplayLevel(raw: string): DisplayLevel {
  const l = raw.toLowerCase();
  if (l === "warning" || l === "warn") return "warning";
  if (l === "error" || l === "critical" || l === "fatal") return "error";
  if (l === "debug" || l === "verbose" || l === "trace") return "debug";
  return "info";
}

const LEVEL_META: Record<DisplayLevel, {
  label: string;
  icon: typeof Info;
  color: string;
  cardBg: string;
  iconColor: string;
}> = {
  info:    { label: "Info",    icon: Info,          color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",   cardBg: "bg-blue-500/10",   iconColor: "text-blue-600" },
  warning: { label: "Warning", icon: AlertTriangle,  color: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400", cardBg: "bg-yellow-500/10", iconColor: "text-yellow-600" },
  error:   { label: "Error",   icon: XCircle,        color: "bg-red-500/10 text-red-700 dark:text-red-400",     cardBg: "bg-red-500/10",    iconColor: "text-red-600" },
  debug:   { label: "Debug",   icon: Bug,            color: "bg-gray-500/10 text-gray-700 dark:text-gray-400",  cardBg: "bg-gray-500/10",   iconColor: "text-gray-600" },
};

export function LogsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["admin-logs", levelFilter],
    queryFn: () => getLogs(levelFilter === "all" ? undefined : levelFilter, 200),
    refetchInterval: 30_000, // auto-refresh every 30 s
  });

  const entries: LogEntry[] = data?.entries ?? [];
  const counts = data?.counts ?? {};

  // Aggregate counts by display level
  const countFor = (tier: DisplayLevel) =>
    Object.entries(counts)
      .filter(([k]) => toDisplayLevel(k) === tier)
      .reduce((s, [, v]) => s + v, 0);

  const infoCount    = countFor("info");
  const warningCount = countFor("warning");
  const errorCount   = countFor("error");
  const debugCount   = countFor("debug");

  // Client-side search
  const filtered = entries.filter((log) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      log.message.toLowerCase().includes(q) ||
      (log.sourceContext?.toLowerCase().includes(q) ?? false) ||
      (log.exception?.toLowerCase().includes(q) ?? false)
    );
  });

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
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`size-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(["info", "warning", "error", "debug"] as DisplayLevel[]).map((tier) => {
          const m = LEVEL_META[tier];
          const Icon = m.icon;
          const count = tier === "info" ? infoCount : tier === "warning" ? warningCount : tier === "error" ? errorCount : debugCount;
          return (
            <Card key={tier}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{m.label}</p>
                    <p className="text-2xl mt-1">{count}</p>
                  </div>
                  <div className={`size-12 rounded-full ${m.cardBg} flex items-center justify-center`}>
                    <Icon className={`size-6 ${m.iconColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search by message, source context, or exception..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-full lg:w-[160px]">
                <Filter className="size-4 mr-2" />
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="Information">Info</SelectItem>
                <SelectItem value="Warning">Warning</SelectItem>
                <SelectItem value="Error">Error</SelectItem>
                <SelectItem value="Debug">Debug</SelectItem>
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
            {data && (
              <span className="text-sm font-normal text-muted-foreground ml-1">
                — {data.total} total buffered
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-8 animate-spin text-muted-foreground" />
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <AlertCircle className="size-8 text-destructive" />
              <p className="text-muted-foreground">Failed to load logs.</p>
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[190px]">Timestamp</TableHead>
                      <TableHead className="w-[110px]">Level</TableHead>
                      <TableHead className="w-[200px]">Source</TableHead>
                      <TableHead>Message</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                          No logs found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filtered.map((log) => {
                        const tier = toDisplayLevel(log.level);
                        const m = LEVEL_META[tier];
                        const Icon = m.icon;
                        return (
                          <TableRow key={log.id}>
                            <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                              {new Date(log.timestamp).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Badge className={m.color}>
                                <span className="flex items-center gap-1">
                                  <Icon className="size-3.5" />
                                  {m.label}
                                </span>
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground truncate max-w-[200px]" title={log.sourceContext ?? ""}>
                              {log.sourceContext
                                ? log.sourceContext.split(".").pop()
                                : "—"}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="text-sm">{log.message}</p>
                                {log.exception && (
                                  <p className="text-xs text-red-500 mt-1 font-mono whitespace-pre-wrap break-all">
                                    {log.exception.split("\n")[0]}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
