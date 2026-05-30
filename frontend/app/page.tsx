"use client";

/**
 * FaithGuide AI - Root Page
 * 
 * Unifies the sidebar, header, and active tab content workspaces
 * (Interactive Chat, Sacred Art Gen, Pastoral Writer) under global state controls.
 */

import React, { useState, useEffect } from "react";
import { useApp } from "@/lib/app-context";
import { useChat } from "@/lib/chat-context";
import Sidebar from "@/components/sidebar";
import Header from "@/components/header";
import ChatInterface from "@/components/chat-interface";
import ImageGenerator from "@/components/image-generator";
import ContentGenerator from "@/components/content-generator";
import { Sparkles, Church, AlertCircle } from "lucide-react";

export default function Home() {
  const { sidebarOpen } = useApp();
  const { loadConversations } = useChat();
  const [activeTab, setActiveTab] = useState<"chat" | "image" | "content">("chat");

  // Load conversations on component mount
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#080B11] text-slate-100 font-sans">
      {/* 1. Sidebar on the left */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* 2. Main content viewport wrapper */}
      <div className="flex flex-1 flex-col overflow-hidden">
        
        {/* Top header navigation */}
        <Header />

        {/* Dynamic workspaces body */}
        <main className="flex-1 overflow-hidden relative flex flex-col">
          
          {/* Background divine decorative radial gradients */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-[30%] -right-[20%] w-[700px] h-[700px] rounded-full bg-[#6C3CE1]/5 blur-[120px]" />
            <div className="absolute -bottom-[30%] -left-[20%] w-[700px] h-[700px] rounded-full bg-[#D4A84B]/3 blur-[120px]" />
          </div>

          {/* Render corresponding workspace panels */}
          <div className="flex-1 flex flex-col overflow-hidden relative z-10">
            {activeTab === "chat" && <ChatInterface />}
            {activeTab === "image" && <ImageGenerator />}
            {activeTab === "content" && <ContentGenerator />}
          </div>

        </main>

      </div>
    </div>
  );
}
