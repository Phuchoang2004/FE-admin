import axios from "axios";
import Cookies from "js-cookie";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api",
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = Cookies.get("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
  statusCode?: number;
};

export const getUploadUrl = (path: string): string => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  const base = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api";
  const baseUrl = base.replace(/\/api\/?$/, "");
  return `${baseUrl}${path}`;
};

export const uploadFile = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<ApiResponse<{ url: string }>>("/uploads", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data?.url ?? "";
};
