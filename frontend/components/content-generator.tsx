"use client";

/**
 * FaithGuide AI - Liturgical Writer Suite
 * 
 * Streams structured pastoral, liturgical, and devotional resources
 * (sermons, Bible study courses, comparisons) aligned with specific denominational theology.
 */

import React, { useState } from "react";
import { streamContent } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { 
  Sparkles, 
  BookOpen, 
  FileText, 
  Copy, 
  Check, 
  Heart, 
  Scroll, 
  HelpCircle,
  FileDown
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface TemplateOption {
  id: string;
  name: string;
  icon: React.ReactNode;
  desc: string;
}

export default function ContentGenerator() {
  const { denomination } = useApp();
  const [topic, setTopic] = useState("");
  const [contentType, setContentType] = useState("devotional");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [copied, setCopied] = useState(false);

  const templates: TemplateOption[] = [
    {
      id: "devotional",
      name: "Daily Devotional",
      icon: <Heart className="h-4 w-4" />,
      desc: "Scripture passage reflection, prayer points, and modern life application.",
    },
    {
      id: "sermon",
      name: "Sermon Outline",
      icon: <Scroll className="h-4 w-4" />,
      desc: "Structured outline with introduction, exegetical points, and application.",
    },
    {
      id: "bible_study",
      name: "Bible Study Guide",
      icon: <BookOpen className="h-4 w-4" />,
      desc: "Discussion questions, contextual history, and scripture readings.",
    },
    {
      id: "theological_comparison",
      name: "Theological Essay",
      icon: <HelpCircle className="h-4 w-4" />,
      desc: "Neutral exploration of how Catholic, Protestant, and Orthodox views compare.",
    },
  ];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;

    setLoading(true);
    setError(null);
    setContent("");

    try {
      await streamContent(
        {
          topic: topic,
          content_type: contentType,
          denomination: denomination,
        },
        // onToken
        (token) => {
          setContent((prev) => prev + token);
        },
        // onDone
        () => {
          setLoading(false);
        },
        // onError
        (err) => {
          setError(err || "Failed to generate content.");
          setLoading(false);
        }
      );
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Quick topics customized for RAG and denominational checks
  const sampleTopics = [
    "What the Bible says about humility and pride in daily decisions",
    "A guide to understanding the Trinity in scripture and history",
    "Exposition on Roman 8:28 - all things working together for good",
    "How to maintain a vibrant prayer life in a distracting digital world"
  ];

  // Helper to render markdown nicely without a heavy package
  const renderMarkdown = (text: string) => {
    if (!text) return <p className="italic text-slate-500 text-sm">Output will stream here in real-time...</p>;

    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith("### ")) {
        return <h4 key={idx} className="text-sm font-bold text-[#D4A84B] tracking-wide mt-4 mb-1.5 uppercase font-mono">{line.slice(4)}</h4>;
      }
      if (line.startsWith("## ")) {
        return <h3 key={idx} className="text-base font-bold text-[#FFF5DE] font-serif border-b border-[#232F52] pb-1 mt-6 mb-3">{line.slice(3)}</h3>;
      }
      if (line.startsWith("# ")) {
        return <h2 key={idx} className="text-xl font-serif font-black text-white mt-8 mb-4 tracking-normal">{line.slice(2)}</h2>;
      }

      // Bullet points
      if (line.startsWith("- ") || line.startsWith("* ")) {
        const boldParts = line.slice(2).split(/\*\*([\s\S]*?)\*\*/g);
        return (
          <li key={idx} className="ml-4 list-disc text-xs text-slate-300 leading-relaxed mb-1">
            {boldParts.map((part, bIdx) => bIdx % 2 === 1 ? <strong key={bIdx} className="font-semibold text-slate-100">{part}</strong> : part)}
          </li>
        );
      }

      // Number lists
      if (/^\d+\.\s/.test(line)) {
        const numPart = line.match(/^\d+\.\s/)![0];
        const contentPart = line.slice(numPart.length);
        const boldParts = contentPart.split(/\*\*([\s\S]*?)\*\*/g);
        return (
          <li key={idx} className="ml-4 list-decimal text-xs text-slate-300 leading-relaxed mb-1">
            {boldParts.map((part, bIdx) => bIdx % 2 === 1 ? <strong key={bIdx} className="font-semibold text-slate-100">{part}</strong> : part)}
          </li>
        );
      }

      // Bold text in paragraphs
      const boldParts = line.split(/\*\*([\s\S]*?)\*\*/g);
      return (
        <p key={idx} className="text-xs text-slate-300 leading-relaxed mb-3">
          {boldParts.map((part, bIdx) => bIdx % 2 === 1 ? <strong key={bIdx} className="font-semibold text-slate-100">{part}</strong> : part)}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-[#0D1324] overflow-y-auto px-6 py-8 scrollbar-thin">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        
        {/* Page Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#232F52] pb-6 gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold tracking-wide text-[#FFF5DE]">
              Liturgical Writer Suite
            </h2>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Construct sermon structures, bible study sheets, devotions, and theological briefings automatically configured for <span className="font-semibold text-[#D4A84B]">{denomination}</span> lenses.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full bg-[#1A233C] px-3.5 py-1.5 border border-[#2B3B66] text-xs font-semibold text-[#D4A84B]">
            <Scroll className="h-4 w-4" />
            <span>Exegesis & Synthesis Engine</span>
          </div>
        </div>

        {/* Form & Workspace layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Controls Column (left) */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleGenerate} className="space-y-6">
              
              {/* Type Select */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#D4A84B] flex items-center gap-1.5">
                  <FileText className="h-4 w-4" /> 1. Select Template Type
                </label>
                <div className="flex flex-col gap-2">
                  {templates.map((t) => {
                    const isSelected = contentType === t.id;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => setContentType(t.id)}
                        className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "bg-[#1E2342] border-[#D4A84B] text-[#FFF5DE]"
                            : "bg-[#111726]/40 border-[#232F52] text-slate-400 hover:bg-[#182035] hover:text-slate-200"
                        }`}
                      >
                        <span className="text-[#D4A84B] mt-0.5">{t.icon}</span>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-slate-200">{t.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{t.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topic Prompt */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#D4A84B] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" /> 2. Enter Subject / Topic
                </label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. 'Forgiveness in Jesus teachings' or 'Comparison of scripture authority models'..."
                  rows={4}
                  className="w-full resize-none rounded-xl bg-[#121827] border border-[#232F52] px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#D4A84B] focus:border-[#D4A84B]"
                  maxLength={500}
                  required
                />
                
                {/* Topic suggestions */}
                <div className="space-y-1.5 mt-2">
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">
                    Suggested Study Topics:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {sampleTopics.map((sText, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setTopic(sText)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#141B30]/60 border border-[#232F52]/55 hover:border-[#D4A84B]/40 text-[10px] text-slate-400 hover:text-slate-200 truncate transition-all font-sans"
                      >
                        {sText}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Generate button */}
              <Button
                type="submit"
                disabled={loading || !topic.trim()}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C3CE1] to-[#8C5CFF] hover:from-[#5A2EC7] hover:to-[#7B4AFF] text-white py-6 shadow-md shadow-[#6C3CE1]/20 border border-[#8C5CFF]/30 transition-all font-semibold"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-1" />
                    Exegeting Theological Outlines...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#FFF5DE]" /> Formulate Sacred Text
                  </>
                )}
              </Button>

            </form>
          </div>

          {/* Results Editor Column (right) */}
          <div className="lg:col-span-7 flex flex-col h-full">
            <div className="rounded-2xl border border-[#232F52] bg-[#111627]/80 backdrop-blur-md p-6 flex flex-col min-h-[450px] shadow-lg">
              
              {/* Output Actions Bar */}
              <div className="flex items-center justify-between border-b border-[#232F52] pb-3 mb-4">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                  {loading ? "⚡ Scribing Document Stream..." : "📝 Completed Document"}
                </span>
                
                {content && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopy}
                      className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-[#D4A84B] px-2 py-1 bg-[#1A233C] rounded-lg border border-[#2B3B66] transition-colors"
                      title="Copy to clipboard"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy Text</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Text content scroll viewport */}
              <div className="flex-1 overflow-y-auto max-h-[500px] scrollbar-thin pr-1 select-text selection:bg-[#6C3CE1]/30">
                {error ? (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex flex-col gap-2">
                    <p className="font-bold">Generation failed</p>
                    <p>{error}</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {renderMarkdown(content)}
                  </div>
                )}

                {loading && (
                  <div className="inline-block mt-4 w-4 h-4 rounded-full bg-[#D4A84B] animate-ping" />
                )}
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
