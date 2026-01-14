import axios, { type AxiosRequestConfig } from "axios";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5001/api";

const axiosInstance = axios.create({
  baseURL: apiUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const fetchApi = async (url: string, options?: AxiosRequestConfig) => {
  try {
    const response = await axiosInstance({
      url,
      method: options?.method || "GET",
      data: options?.data,
      headers: options?.headers,
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to fetch data");
    }
    throw error;
  }
};

export interface StreamChatOptions {
  assistantId: string;
  message: string;
  messages?: Array<{ role: "user" | "assistant"; content: string }>;
  onChunk: (chunk: string) => void;
  onComplete: (fullResponse: string) => void;
  onError: (error: Error) => void;
  signal?: AbortSignal;
}

export const streamChatApi = async (options: StreamChatOptions) => {
  const { assistantId, message, messages, onChunk, onComplete, onError, signal } = options;

  try {
    // Get axios instance config for base URL and auth headers
    const config = axiosInstance.defaults;
    const baseURL = config.baseURL || apiUrl;
    const token = localStorage.getItem("token");

    // Build full URL
    const url = `${baseURL}/chat`;

    // Use fetch for streaming (axios doesn't support SSE streaming in browser)
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({
        assistantId,
        message,
        messages: messages || [],
      }),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Failed to send message");
    }

    if (!response.body) {
      throw new Error("No response body");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullResponse = "";

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));

            if (data.chunk) {
              fullResponse += data.chunk;
              onChunk(data.chunk);
            } else if (data.done) {
              onComplete(data.response || fullResponse);
              return;
            } else if (data.error) {
              throw new Error(data.error);
            }
          } catch (parseError) {
            console.error("Error parsing SSE data:", parseError);
          }
        }
      }
    }

    // If we exit the loop without a done signal, complete with what we have
    onComplete(fullResponse);
  } catch (error: any) {
    if (error.name === "AbortError") {
      onError(new Error("Request cancelled"));
      return;
    }
    onError(error instanceof Error ? error : new Error(error.message || "Failed to stream chat"));
  }
};

export default fetchApi;