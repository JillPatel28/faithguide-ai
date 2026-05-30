"use client";

/**
 * FaithGuide AI - Chat Context
 * 
 * State management for the chat interface including messages,
 * streaming state, and conversation management.
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import {
  streamChat,
  fetchConversations,
  fetchConversation,
  deleteConversation as apiDeleteConversation,
  type ChatMessage,
  type Conversation,
} from "@/lib/api";
import { useApp } from "@/lib/app-context";

// ============================================================
// Types
// ============================================================

export interface ChatContextType {
  messages: ChatMessage[];
  conversations: Conversation[];
  activeConversationId: string | null;
  isStreaming: boolean;
  error: string | null;
  sendMessage: (message: string) => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  loadConversations: () => Promise<void>;
  startNewConversation: () => void;
  deleteConversation: (id: string) => Promise<void>;
  clearError: () => void;
}

// ============================================================
// Context
// ============================================================

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { denomination } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const loadConversations = useCallback(async () => {
    try {
      const convs = await fetchConversations();
      setConversations(convs);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    }
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    try {
      const data = await fetchConversation(id);
      setActiveConversationId(id);
      setMessages(
        data.messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
          id: m.id,
          timestamp: m.timestamp,
          metadata: m.metadata ?? undefined,
        })),
      );
    } catch (err) {
      setError("Failed to load conversation");
      console.error(err);
    }
  }, []);

  const startNewConversation = useCallback(() => {
    setActiveConversationId(null);
    setMessages([]);
    setError(null);
  }, []);

  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        await apiDeleteConversation(id);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) {
          startNewConversation();
        }
      } catch (err) {
        setError("Failed to delete conversation");
        console.error(err);
      }
    },
    [activeConversationId, startNewConversation],
  );

  const sendMessage = useCallback(
    async (message: string) => {
      if (isStreaming || !message.trim()) return;

      setIsStreaming(true);
      setError(null);

      // Add user message to UI immediately
      const userMessage: ChatMessage = {
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);

      // Prepare assistant message placeholder
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);

      let currentConvId = activeConversationId;

      await streamChat(
        message,
        currentConvId,
        denomination,
        // onData
        (data) => {
          if (data.type === "meta" && data.conversation_id) {
            currentConvId = data.conversation_id;
            setActiveConversationId(data.conversation_id);
          } else if (data.type === "token" && data.content) {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last && last.role === "assistant") {
                updated[updated.length - 1] = {
                  ...last,
                  content: last.content + data.content,
                };
              }
              return updated;
            });
          } else if (data.type === "moderation_block") {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last && last.role === "assistant") {
                updated[updated.length - 1] = {
                  ...last,
                  content: data.content || "Content blocked by moderation.",
                };
              }
              return updated;
            });
          } else if (data.type === "citations") {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last && last.role === "assistant") {
                updated[updated.length - 1] = {
                  ...last,
                  metadata: {
                    citations_validated: data.valid_count || 0,
                    invalid_citations: data.invalid_refs?.length || 0,
                    // Store the actual array of invalid references for bubble rendering
                    invalid_refs: data.invalid_refs as any,
                  },
                };
              }
              return updated;
            });
          } else if (data.type === "error") {
            setError(data.content || "An error occurred");
          }
        },
        // onDone
        () => {
          setIsStreaming(false);
          // Refresh conversation list
          loadConversations();
        },
        // onError
        (errMsg) => {
          setIsStreaming(false);
          setError(errMsg);
          // Remove empty assistant message on error
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === "assistant" && !last.content) {
              updated.pop();
            }
            return updated;
          });
        },
      );
    },
    [isStreaming, activeConversationId, denomination, loadConversations],
  );

  return (
    <ChatContext.Provider
      value={{
        messages,
        conversations,
        activeConversationId,
        isStreaming,
        error,
        sendMessage,
        loadConversation,
        loadConversations,
        startNewConversation,
        deleteConversation,
        clearError,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat(): ChatContextType {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat must be used within ChatProvider");
  return context;
}
