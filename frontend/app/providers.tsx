"use client";

import React from "react";
import { AppProvider } from "@/lib/app-context";
import { ChatProvider } from "@/lib/chat-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <ChatProvider>
        {children}
      </ChatProvider>
    </AppProvider>
  );
}
