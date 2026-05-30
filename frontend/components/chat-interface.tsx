"use client";

/**
 * FaithGuide AI - Chat Interface Component
 * 
 * Provides the interactive scrollable message stream, quick prompt suggestion chips,
 * and the chat text area with loading and streaming indicators.
 */

import React, { useEffect, useRef, useState } from "react";
import { useChat } from "@/lib/chat-context";
import { useApp } from "@/lib/app-context";
import MessageBubble from "./message-bubble";
import { 
  Send, 
  Sparkles, 
  BookOpen, 
  HelpCircle,
  ArrowDown,
  Lock
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ChatInterface() {
  const { messages, sendMessage, isStreaming, error, clearError } = useChat();
  const { denomination } = useApp();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // Suggestions customized per active denomination/features
  const suggestions = [
    {
      title: "Theological Dialogue",
      desc: "Catholic vs Protestant view of Eucharist/Communion.",
      prompt: "Can you explain how the Sacrament of Communion is viewed differently in Catholic and Protestant theology? Please present both perspectives with theological neutrality.",
    },
    {
      title: "RAG Scripture Retrieval",
      desc: "What does the Bible say about forgiveness?",
      prompt: "What does the Bible teach about forgiveness and reconciliation? Summarize key teachings using the scripture context.",
    },
    {
      title: "Hallucination Check",
      desc: "Test the RAG verification system.",
      prompt: "Quote and explain Hezekiah 4:7 and Proverbs 32:10.",
    },
    {
      title: "Orthodox Tradition",
      desc: "Explain the theological role of icons.",
      prompt: "What is the theological significance of holy icons in the Orthodox Church?",
    },
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    // Show scroll button if user has scrolled up significantly
    setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 300);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    const text = input;
    setInput("");
    await sendMessage(text);
  };

  const handleSuggestionClick = async (promptText: string) => {
    if (isStreaming) return;
    await sendMessage(promptText);
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-[#0D1324] relative">
      {/* Scrollable messages container */}
      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin"
      >
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto mt-12 flex flex-col items-center text-center">
            {/* Spiritual iconography */}
            <div className="relative mb-6">
              <div className="absolute inset-0 rounded-full bg-[#6C3CE1]/20 blur-xl animate-pulse" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#D4A84B]/40 bg-[#12192D] shadow-inner">
                <Sparkles className="h-10 w-10 text-[#D4A84B]" />
              </div>
            </div>
            
            <h2 className="font-serif text-3xl font-bold tracking-wide text-[#FFF5DE]">
              How may I assist your spiritual journey today?
            </h2>
            <p className="mt-3 text-slate-400 text-sm max-w-lg leading-relaxed font-sans">
              Welcome to <span className="text-[#D4A84B] font-semibold">FaithGuide AI</span>. I am configured with multi-confessional Christian theology and grounded with a secure RAG vector store to prevent factual hallucinations.
            </p>

            {/* Starter prompts grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mt-10 text-left">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSuggestionClick(s.prompt)}
                  className="p-4 rounded-2xl bg-[#141B30]/80 border border-[#232F52] hover:bg-[#1A233C] hover:border-[#D4A84B]/60 transition-all duration-300 text-left group shadow-md"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-[#D4A84B] uppercase tracking-wider font-mono">
                      {s.title}
                    </span>
                    <BookOpen className="h-3.5 w-3.5 text-slate-500 group-hover:text-[#D4A84B] transition-colors" />
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {s.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            {messages.map((msg, index) => (
              <MessageBubble key={index} message={msg} />
            ))}
            
            {/* Streaming typing loader */}
            {isStreaming && messages[messages.length - 1]?.content === "" && (
              <div className="flex items-center gap-2.5 pl-3 py-4 text-xs text-slate-400 font-mono animate-pulse">
                <Sparkles className="h-4 w-4 text-[#D4A84B] animate-spin" />
                <span>FaithGuide is searching RAG Scripture Database and consulting {denomination} history...</span>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll-to-Bottom button */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 right-8 bg-[#6C3CE1] hover:bg-[#5D2DCC] text-white p-2.5 rounded-full shadow-lg border border-[#8C5CFF]/30 transition-all duration-300 animate-bounce"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
      )}

      {/* Message input bar */}
      <div className="border-t border-[#232F52] bg-[#0A0D16] p-4">
        <div className="max-w-3xl mx-auto">
          {error && (
            <div className="mb-3 rounded-xl bg-rose-500/10 border border-rose-500/20 px-4 py-2.5 text-xs text-rose-300 flex items-center justify-between shadow-sm">
              <span className="font-sans">⚠️ Error: {error}</span>
              <button 
                onClick={clearError}
                className="font-bold text-rose-400 hover:text-rose-200 transition-colors uppercase font-mono tracking-wider ml-2"
              >
                Dismiss
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={`Ask FaithGuide AI (perspectives: ${denomination})...`}
              rows={2}
              className="flex-1 resize-none rounded-2xl bg-[#121827] border border-[#232F52] px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#D4A84B] focus:border-[#D4A84B] disabled:opacity-50 scrollbar-none"
              disabled={isStreaming}
            />
            <Button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="h-[52px] w-[52px] rounded-2xl bg-[#6C3CE1] hover:bg-[#5B2EC5] text-white border border-[#8C5CFF]/30 flex items-center justify-center transition-all shrink-0 self-end shadow-md hover:scale-105 active:scale-95"
            >
              <Send className="h-5 w-5" />
            </Button>
          </form>

          <p className="mt-2 text-center text-[10px] text-slate-500 font-sans">
            AI can hallucinate or display confessional biases. FaithGuide utilizes real-time semantic RAG scripture checking to minimize theological errors.
          </p>
        </div>
      </div>
    </div>
  );
}
