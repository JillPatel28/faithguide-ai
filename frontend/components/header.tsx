"use client";

/**
 * FaithGuide AI - Header Component
 * 
 * Displays the current perspective details, sidebar toggle,
 * and real-time backend health check status.
 */

import React, { useEffect, useState } from "react";
import { useApp, DENOMINATIONS } from "@/lib/app-context";
import { checkHealth } from "@/lib/api";
import { 
  Menu, 
  Settings, 
  HelpCircle, 
  Activity, 
  ShieldCheck, 
  BookOpen 
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Header() {
  const { toggleSidebar, denomination } = useApp();
  const [healthStatus, setHealthStatus] = useState<"checking" | "online" | "offline">("checking");

  const meta = DENOMINATIONS[denomination] || { label: "General", icon: "🕊️", description: "Christian Theology" };

  useEffect(() => {
    async function getHealth() {
      try {
        const res = await checkHealth();
        if (res.status === "healthy") {
          setHealthStatus("online");
        } else {
          setHealthStatus("offline");
        }
      } catch (err) {
        setHealthStatus("offline");
      }
    }
    getHealth();
    const interval = setInterval(getHealth, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-[#232F52] bg-[#0C1222] px-6 text-slate-100 shadow-md backdrop-blur-md">
      {/* Left side: Menu toggle + Current View Name */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-slate-100 hover:bg-[#1E294B] md:flex"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 border-l border-[#232F52] pl-3">
          <span className="text-xl">{meta.icon}</span>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-[#FFF5DE]">
              {meta.label} Perspective
            </h2>
            <p className="text-[10px] text-slate-400 font-sans hidden sm:block">
              {meta.description}
            </p>
          </div>
        </div>
      </div>

      {/* Right side: Health, system stats & quick actions */}
      <div className="flex items-center gap-4">
        {/* Shield verification indicator */}
        <div className="hidden lg:flex items-center gap-1.5 rounded-full bg-[#132C2A]/60 px-3 py-1 border border-[#1C695F]/30 text-[10px] font-semibold text-[#2DD4BF]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Anti-Hallucination Active</span>
        </div>

        {/* Real-time backend status */}
        <div className="flex items-center gap-1.5 rounded-full bg-[#161D32] px-3 py-1 border border-[#26355F] text-[10px] font-medium text-slate-300">
          <Activity className="h-3 w-3 animate-pulse text-[#D4A84B]" />
          <span>RAG Engine: </span>
          <span
            className={`font-semibold ${
              healthStatus === "online"
                ? "text-emerald-400"
                : healthStatus === "offline"
                ? "text-rose-400"
                : "text-amber-400 animate-pulse"
            }`}
          >
            {healthStatus.toUpperCase()}
          </span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="text-slate-400 hover:text-slate-100 hover:bg-[#1E294B]"
            title="Scribal Help"
            onClick={() => alert("FaithGuide AI features automated scripture verification. If the model quotes a verse incorrectly, the validation engine flags it automatically.")}
          >
            <HelpCircle className="h-4.5 w-4.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-slate-400 hover:text-slate-100 hover:bg-[#1E294B]"
            title="System Parameters"
          >
            <Settings className="h-4.5 w-4.5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
