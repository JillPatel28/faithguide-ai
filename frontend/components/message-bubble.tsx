"use client";

/**
 * FaithGuide AI - Message Bubble Component
 * 
 * Renders user and assistant messages with professional styling,
 * formatting, scripture citation parsing, and the interactive RAG validation shield.
 */

import React from "react";
import { type ChatMessage } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { ShieldCheck, AlertTriangle, Book, Clock } from "lucide-react";

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const { denomination } = useApp();
  const isUser = message.role === "user";
  const { metadata } = message;

  // Simple parser to format text with newlines, bolding, and bible verses
  const renderMessageContent = (text: string) => {
    if (!text) return <span className="inline-block w-4 h-4 rounded-full bg-slate-500 animate-ping" />;

    const paragraphs = text.split("\n");
    return paragraphs.map((para, pIdx) => {
      if (!para.trim()) return <div key={pIdx} className="h-2" />;

      // Split by ** for bold elements
      const boldParts = para.split(/\*\*([\s\S]*?)\*\*/g);
      const elements = boldParts.map((part, bIdx) => {
        if (bIdx % 2 === 1) {
          return <strong key={bIdx} className="font-bold text-[#FFF5DE]">{part}</strong>;
        }

        // Highlight scripture patterns like John 3:16 or Proverbs 3:5-6
        // Match standard: [Book] [Chapter]:[Verse]
        const scriptureRegex = /\b((?:[123]\s+)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1\s+Samuel|2\s+Samuel|1\s+Kings|2\s+Kings|1\s+Chronicles|2\s+Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1\s+Corinthians|2\s+Corinthians|Galatians|Ephesians|Philippians|Colossians|1\s+Thessalonians|2\s+Thessalonians|1\s+Timothy|2\s+Timothy|Titus|Philemon|Hebrews|James|1\s+Peter|2\s+Peter|1\s+John|2\s+John|3\s+John|Jude|Revelation)\s+\d+:\d+(?:-\d+)?)\b/gi;

        const specParts = part.split(scriptureRegex);
        return specParts.map((subPart, sIdx) => {
          if (sIdx % 2 === 1) {
            return (
              <span 
                key={sIdx} 
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#272615] border border-[#D4A84B]/40 text-[#D4A84B] font-mono text-xs font-semibold select-all"
              >
                <Book className="h-3 w-3" />
                {subPart}
              </span>
            );
          }
          return subPart;
        });
      });

      return (
        <p key={pIdx} className="leading-relaxed mb-3 text-sm text-slate-200">
          {elements}
        </p>
      );
    });
  };

  return (
    <div className={`flex w-full flex-col ${isUser ? "items-end" : "items-start"} mb-6 animate-fadeIn`}>
      <div className={`flex items-center gap-2 mb-1.5 text-xs text-slate-400 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
        <span className="font-semibold uppercase tracking-wider font-mono">
          {isUser ? "Seeker" : "FaithGuide AI"}
        </span>
        <span className="text-slate-600">•</span>
        <span className="flex items-center gap-1 text-[10px]">
          <Clock className="h-3 w-3" />
          {message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just Now"}
        </span>
      </div>

      <div
        className={`max-w-[85%] rounded-2xl px-5 py-4 shadow-lg ${
          isUser
            ? "rounded-tr-none bg-gradient-to-br from-[#6C3CE1] to-[#5127B6] text-white border border-[#8C5CFF]/30"
            : "rounded-tl-none bg-[#111827]/80 backdrop-blur-md border border-[#232F52] text-slate-200"
        }`}
      >
        {renderMessageContent(message.content)}

        {/* Validation Metadata Shield (RAG Validation Output) */}
        {!isUser && metadata && (metadata.citations_validated !== undefined) && (
          <div className="mt-4 pt-3 border-t border-[#232F52] flex flex-col gap-2">
            {metadata.invalid_citations && metadata.invalid_citations > 0 ? (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-2.5 flex items-start gap-2 text-rose-300">
                <AlertTriangle className="h-4.5 w-4.5 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-rose-400">🛡️ Hallucination Filter Triggered</p>
                  <p className="mt-0.5">The AI cited one or more scriptures not found in the canonical Bible:</p>
                  <ul className="list-disc list-inside mt-1 font-mono text-[10px] space-y-1 bg-[#19151D]/60 p-1.5 rounded border border-rose-500/15">
                    {metadata.invalid_refs?.map((ref, idx) => (
                      <li key={idx}>
                        <span className="font-bold text-rose-300">{ref.reference}</span>: {ref.error}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : metadata.citations_validated > 0 ? (
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2.5 flex items-center gap-2 text-emerald-300">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <div className="text-xs">
                  <span className="font-bold text-emerald-400">🛡️ RAG Verification Active:</span> All citations ({metadata.citations_validated}) matched precisely with canonical scriptures.
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-2 flex items-center gap-2 text-amber-300/80">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span className="text-[10px] font-medium">
                  Shield checked. No scripture citations required validation in this message.
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
