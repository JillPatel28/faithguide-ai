"use client";

/**
 * FaithGuide AI - Sidebar Component
 * 
 * Displays the conversation history, a new chat button,
 * and the denomination selector with rich aesthetics.
 */

import React from "react";
import { useChat } from "@/lib/chat-context";
import { useApp, DENOMINATIONS, type Denomination } from "@/lib/app-context";
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  Sparkles, 
  Image as ImageIcon, 
  Church,
  ChevronLeft,
  BookOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  activeTab: "chat" | "image" | "content";
  setActiveTab: (tab: "chat" | "image" | "content") => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const { 
    conversations, 
    activeConversationId, 
    loadConversation, 
    startNewConversation, 
    deleteConversation 
  } = useChat();

  const { 
    denomination, 
    setDenomination, 
    sidebarOpen, 
    toggleSidebar 
  } = useApp();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[#232F52] bg-[#0B0F19] text-slate-100 transition-transform duration-300 ease-in-out md:static ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full md:hidden"
      }`}
    >
      {/* Sidebar Header */}
      <div className="flex h-16 items-center justify-between px-6 border-b border-[#232F52] bg-[#0A0D16]">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#6C3CE1] to-[#9D72FF] shadow-lg shadow-[#6C3CE1]/30">
            <Church className="h-5 w-5 text-[#FFF5DE]" />
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold tracking-wide text-[#FFF5DE]">
              FaithGuide <span className="text-[#D4A84B] font-sans text-xs uppercase tracking-widest font-semibold ml-1">AI</span>
            </h1>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-slate-100 hover:bg-[#1E294B] md:hidden"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
      </div>

      {/* Main Actions */}
      <div className="p-4 space-y-3">
        <Button
          onClick={() => {
            startNewConversation();
            setActiveTab("chat");
          }}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C3CE1] to-[#8C5CFF] hover:from-[#5A2EC7] hover:to-[#7B4AFF] text-white py-6 shadow-md shadow-[#6C3CE1]/20 border border-[#8C5CFF]/30 transition-all duration-300 font-medium"
        >
          <Plus className="h-4 w-4" /> New Conversation
        </Button>

        {/* Tab Switchers */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#121929] rounded-xl border border-[#232F52]">
          <button
            onClick={() => setActiveTab("chat")}
            className={`flex flex-col items-center gap-1 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === "chat"
                ? "bg-[#6C3CE1] text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#1C253D]"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            <span>Chat</span>
          </button>
          <button
            onClick={() => setActiveTab("image")}
            className={`flex flex-col items-center gap-1 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === "image"
                ? "bg-[#6C3CE1] text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#1C253D]"
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Art Gen</span>
          </button>
          <button
            onClick={() => setActiveTab("content")}
            className={`flex flex-col items-center gap-1 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === "content"
                ? "bg-[#6C3CE1] text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#1C253D]"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Writer</span>
          </button>
        </div>
      </div>

      {/* Denomination Selector Box */}
      <div className="px-4 py-2 border-b border-[#232F52] bg-[#0E1524]">
        <label className="text-[10px] font-bold uppercase tracking-wider text-[#D4A84B] block mb-2">
          Theological Perspective
        </label>
        <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin">
          {(Object.keys(DENOMINATIONS) as Denomination[]).map((key) => {
            const item = DENOMINATIONS[key];
            const isSelected = denomination === key;
            return (
              <button
                key={key}
                onClick={() => setDenomination(key)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left border text-xs transition-all duration-200 group ${
                  isSelected
                    ? "bg-[#1E2342] border-[#D4A84B] text-[#FFF5DE]"
                    : "bg-[#111726]/40 border-transparent text-slate-400 hover:bg-[#182035] hover:text-slate-200"
                }`}
              >
                <span className="text-base group-hover:scale-110 transition-transform">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{item.label}</p>
                  <p className="text-[10px] text-slate-500 truncate">{item.description}</p>
                </div>
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4A84B]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin">
        <h3 className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
          <BookOpen className="h-3 w-3" /> Recent Consultations
        </h3>
        
        {conversations.length === 0 ? (
          <div className="text-center py-8 px-4 text-xs text-slate-500 font-sans italic border border-dashed border-[#232F52]/40 rounded-xl m-2">
            No history yet.<br/>Start a conversation above!
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = activeConversationId === conv.id;
            const itemMetadata = DENOMINATIONS[conv.denomination as Denomination] || { icon: "🕊️" };
            return (
              <div
                key={conv.id}
                className={`group flex items-center justify-between rounded-xl border px-3 py-2.5 transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#161D30] border-[#384873] text-white shadow-sm"
                    : "bg-transparent border-transparent text-slate-400 hover:bg-[#12192A] hover:text-slate-200"
                }`}
                onClick={() => {
                  loadConversation(conv.id);
                  setActiveTab("chat");
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="text-sm bg-[#1A233C] px-1.5 py-0.5 rounded-md border border-[#2B3B66]">
                    {itemMetadata.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">
                      {conv.title || "Spiritual Dialogue"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {new Date(conv.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 p-1 rounded hover:bg-[#1D2741] transition-all"
                  title="Delete consultation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-[#232F52] bg-[#0A0D16] text-[10px] text-slate-500 flex flex-col gap-1">
        <p className="font-semibold text-[#D4A84B]/80 font-sans tracking-wide">
          🛡️ AI Theology Shield Active
        </p>
        <p>Grounded in Scripture. Free from hallucination. Neutral across confessions.</p>
      </div>
    </aside>
  );
}
