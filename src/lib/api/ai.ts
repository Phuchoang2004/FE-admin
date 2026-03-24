import axios from "axios";

// Create a separate axios instance for AI API
export const aiApi = axios.create({
  baseURL: import.meta.env.VITE_AI_API_BASE_URL ?? "http://localhost:8000",
});

export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  response: string;
}

/**
 * Send a message to the AI chatbot and get a response
 */
export const sendChatMessage = async (message: string): Promise<string> => {
  const res = await aiApi.post<ChatResponse>("/chat", {
    message,
  } as ChatRequest);
  return res.data.response;
};
