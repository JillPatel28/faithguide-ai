/**
 * FaithGuide AI - API Client
 * 
 * Handles all communication with the FastAPI backend including
 * streaming chat responses, image generation, and conversation management.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ============================================================
// Types
// ============================================================

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  metadata?: {
    citations_validated?: number;
    invalid_citations?: number;
    invalid_refs?: Array<{ reference: string; error: string }>;
  };
}

export interface Conversation {
  id: string;
  denomination: string;
  title?: string;
  created_at: string;
  updated_at: string;
}

export interface ImageGenerationRequest {
  prompt: string;
  style?: string;
  size?: string;
  quality?: string;
}

export interface ImageGenerationResponse {
  success: boolean;
  image_url?: string;
  revised_prompt?: string;
  error?: string;
}

export interface ContentRequest {
  topic: string;
  content_type: string;
  denomination: string;
  conversation_id?: string;
}

export type StreamCallback = (data: {
  type: "meta" | "token" | "citations" | "error" | "moderation_block";
  content?: string;
  conversation_id?: string;
  denomination?: string;
  valid_count?: number;
  invalid_refs?: Array<{ reference: string; error: string }>;
  category?: string;
}) => void;

// ============================================================
// Chat API
// ============================================================

/**
 * Send a chat message and stream the response via SSE.
 * 
 * @param message - User's message text
 * @param conversationId - Optional existing conversation ID
 * @param denomination - Selected denomination
 * @param onData - Callback for each streamed data chunk
 * @param onDone - Callback when streaming is complete
 * @param onError - Callback for errors
 */
export async function streamChat(
  message: string,
  conversationId: string | null,
  denomination: string,
  onData: StreamCallback,
  onDone: () => void,
  onError: (error: string) => void,
): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/api/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        denomination,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            onDone();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            onData(parsed);
          } catch {
            // Skip malformed JSON
          }
        }
      }
    }

    onDone();
  } catch (error) {
    onError(error instanceof Error ? error.message : "Unknown error");
  }
}

/**
 * Stream structured content generation (sermons, devotionals, etc.)
 */
export async function streamContent(
  request: ContentRequest,
  onToken: (token: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/api/chat/content`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || `HTTP error: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            onDone();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === "token") onToken(parsed.content);
            if (parsed.type === "error") onError(parsed.content);
          } catch {
            // Skip malformed JSON
          }
        }
      }
    }

    onDone();
  } catch (error) {
    onError(error instanceof Error ? error.message : "Unknown error");
  }
}

// ============================================================
// Conversation API
// ============================================================

export async function fetchConversations(): Promise<Conversation[]> {
  const response = await fetch(`${API_BASE}/api/chat/conversations`);
  if (!response.ok) throw new Error("Failed to fetch conversations");
  return response.json();
}

export async function fetchConversation(id: string): Promise<{
  conversation: Conversation;
  messages: ChatMessage[];
}> {
  const response = await fetch(`${API_BASE}/api/chat/conversations/${id}`);
  if (!response.ok) throw new Error("Failed to fetch conversation");
  return response.json();
}

export async function deleteConversation(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/chat/conversations/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete conversation");
}

// ============================================================
// Image API
// ============================================================

export async function generateImage(
  request: ImageGenerationRequest,
): Promise<ImageGenerationResponse> {
  const response = await fetch(`${API_BASE}/api/image/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || "Image generation failed");
  }

  return response.json();
}

export async function fetchImageStyles(): Promise<
  Record<string, { name: string; description: string }>
> {
  const response = await fetch(`${API_BASE}/api/image/styles`);
  if (!response.ok) throw new Error("Failed to fetch styles");
  return response.json();
}

// ============================================================
// Health API
// ============================================================

export async function checkHealth(): Promise<{ status: string }> {
  const response = await fetch(`${API_BASE}/api/health`);
  if (!response.ok) throw new Error("Health check failed");
  return response.json();
}
