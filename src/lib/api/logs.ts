import { api } from "./client";

export interface LogEntry {
  id: string;
  timestamp: string; // ISO string
  level: string;     // "Information" | "Warning" | "Error" | "Debug" | "Critical"
  message: string;
  exception?: string;
  sourceContext?: string;
}

export interface LogsResponse {
  total: number;
  counts: Record<string, number>;
  entries: LogEntry[];
}

export const getLogs = async (level?: string, limit = 200): Promise<LogsResponse> => {
  const params: Record<string, string | number> = { limit };
  if (level && level !== "all") params.level = level;
  const res = await api.get<LogsResponse>("/logs", { params });
  return res.data;
};
