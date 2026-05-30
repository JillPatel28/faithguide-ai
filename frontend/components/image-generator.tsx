"use client";

/**
 * FaithGuide AI - Christian Art Generator
 * 
 * Provides an interactive UI to select art styles (stained glass,
 * Renaissance painting, Byzantine icon, etc.) and generate Christian art
 * with real-time safety validation.
 */

import React, { useState } from "react";
import { generateImage, type ImageGenerationResponse } from "@/lib/api";
import { 
  Sparkles, 
  Image as ImageIcon, 
  Download, 
  AlertCircle, 
  ShieldCheck, 
  Check, 
  Brush,
  Compass,
  Palette
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface StylePreset {
  id: string;
  name: string;
  emoji: string;
  desc: string;
}

const ART_STYLES: StylePreset[] = [
  {
    id: "classical_painting",
    name: "Renaissance Oil",
    emoji: "🎨",
    desc: "Rich warm lighting, Raphael & Caravaggio style",
  },
  {
    id: "stained_glass",
    name: "Gothic Stained Glass",
    emoji: "⛪",
    desc: "Medieval cathedral jewel tones & black lead outlines",
  },
  {
    id: "icon",
    name: "Byzantine Icon",
    emoji: "☦️",
    desc: "Solemn halos, flat gold-leaf divine background",
  },
  {
    id: "watercolor",
    name: "Sacred Watercolor",
    emoji: "🖌️",
    desc: "Ethereal flowing tones, soft reverent light",
  },
  {
    id: "modern_illustration",
    name: "Modern Christian Art",
    emoji: "🕊️",
    desc: "Contemporary, clean graphic lines & inviting colors",
  },
];

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("classical_painting");
  const [size, setSize] = useState("1024x1024");
  const [quality, setQuality] = useState("standard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImageGenerationResponse | null>(null);

  // Quick suggestion chips for easy click-to-generate testing
  const suggestions = [
    "The Good Shepherd carrying a lost lamb back to the flock in a lush green valley.",
    "A peaceful dove descending from radiant golden clouds representing the Holy Spirit.",
    "The Nativity scene under a shining bright star in Bethlehem with soft light casting on the manger.",
    "An empty tomb with bright morning light streaming inside, symbol of resurrection."
  ];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await generateImage({
        prompt: prompt,
        style: selectedStyle,
        size: size,
        quality: quality,
      });

      if (response.success) {
        setResult(response);
      } else {
        setError(response.error || "Image generation failed.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during image generation.");
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (sText: string) => {
    setPrompt(sText);
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-[#0D1324] overflow-y-auto px-6 py-8 scrollbar-thin">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        
        {/* Page Title Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#232F52] pb-6 gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold tracking-wide text-[#FFF5DE]">
              Sacred Christian Art Generator
            </h2>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Co-create beautiful, dignified, and reverent Christian artwork aligned with church traditions. Enforced with safe theology moderation.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full bg-[#1A233C] px-3.5 py-1.5 border border-[#2B3B66] text-xs font-semibold text-[#D4A84B]">
            <Palette className="h-4 w-4" />
            <span>OpenAI DALL·E 3 Engine</span>
          </div>
        </div>

        {/* Two column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Controls Column (left) */}
          <div className="lg:col-span-7 space-y-6">
            
            <form onSubmit={handleGenerate} className="space-y-6">
              {/* Image description Prompt */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#D4A84B] flex items-center gap-1.5">
                  <Compass className="h-4 w-4" /> 1. Describe Your Vision
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the biblical scene, character, or Christian concept in detail (e.g. 'Noah's Ark floating under a beautiful rainbow with peace returning to earth')..."
                  rows={3}
                  className="w-full resize-none rounded-xl bg-[#121827] border border-[#232F52] px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#D4A84B] focus:border-[#D4A84B]"
                  maxLength={400}
                  required
                />
                
                {/* Suggestions chips */}
                <div className="flex flex-wrap gap-2 mt-2">
                  {suggestions.map((sText, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => handleSuggestionClick(sText)}
                      className="px-2.5 py-1 rounded-lg bg-[#141B30] border border-[#232F52] hover:border-[#D4A84B]/60 text-[10px] text-slate-400 hover:text-slate-200 transition-all font-sans"
                    >
                      {sText.slice(0, 30)}...
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Presets Grid Selector */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-[#D4A84B] flex items-center gap-1.5">
                  <Brush className="h-4 w-4" /> 2. Choose Sacred Art Style
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ART_STYLES.map((style) => {
                    const isSelected = selectedStyle === style.id;
                    return (
                      <button
                        type="button"
                        key={style.id}
                        onClick={() => setSelectedStyle(style.id)}
                        className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "bg-[#1E2342] border-[#D4A84B] text-[#FFF5DE]"
                            : "bg-[#111726]/40 border-[#232F52] text-slate-400 hover:bg-[#182035] hover:text-slate-200"
                        }`}
                      >
                        <span className="text-2xl mt-0.5">{style.emoji}</span>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-slate-200">{style.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{style.desc}</p>
                        </div>
                        {isSelected && (
                          <div className="ml-auto shrink-0 flex h-4 w-4 items-center justify-center rounded-full bg-[#D4A84B] text-[#0D1324]">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Technical Options */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Image Proportions
                  </label>
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full rounded-xl bg-[#121827] border border-[#232F52] px-3 py-2 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-[#D4A84B]"
                  >
                    <option value="1024x1024">Square (1:1)</option>
                    <option value="1792x1024">Landscape (16:9)</option>
                    <option value="1024x1792">Portrait (9:16)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    DALL-E Fidelity
                  </label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full rounded-xl bg-[#121827] border border-[#232F52] px-3 py-2 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-[#D4A84B]"
                  >
                    <option value="standard">Standard Quality</option>
                    <option value="hd">High Definition (HD)</option>
                  </select>
                </div>
              </div>

              {/* Generate button */}
              <Button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C3CE1] to-[#8C5CFF] hover:from-[#5A2EC7] hover:to-[#7B4AFF] text-white py-6 shadow-md shadow-[#6C3CE1]/20 border border-[#8C5CFF]/30 transition-all font-semibold"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-1" />
                    Invoking Sacred Palette (approx. 10-15s)...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#FFF5DE]" /> Generate Sacred Art
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Result Gallery/Display Column (right) */}
          <div className="lg:col-span-5 flex flex-col h-full min-h-[400px]">
            <div className="flex-1 flex flex-col rounded-2xl border border-[#232F52] bg-[#111627]/80 backdrop-blur-md p-5 items-center justify-center text-center shadow-lg relative overflow-hidden">
              
              {loading && (
                <div className="space-y-4 py-16 animate-pulse">
                  <div className="relative">
                    <div className="absolute inset-0 bg-[#6C3CE1]/30 blur-2xl rounded-full" />
                    <Palette className="h-16 w-16 text-[#D4A84B] mx-auto animate-spin" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-200">Generating Sacred Art</h3>
                    <p className="text-xs text-slate-400 max-w-[240px] mt-1.5 leading-relaxed">
                      DALL·E 3 is formulating reverent religious imagery matching your specific confessional style parameters...
                    </p>
                  </div>
                </div>
              )}

              {!loading && !error && !result && (
                <div className="py-20 text-slate-400 space-y-4">
                  <div className="h-16 w-16 rounded-2xl bg-[#141B30] border border-[#232F52] flex items-center justify-center mx-auto shadow-inner text-[#D4A84B]">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                  <div>
                    <h4 className="font-serif text-base font-bold text-slate-200">No Image Generated Yet</h4>
                    <p className="text-xs text-slate-500 max-w-[240px] mt-1.5 leading-relaxed mx-auto">
                      Fill out the prompt details on the left and hit generate to witness confessional Christian art generation.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="py-12 px-4 space-y-4 text-center max-w-sm">
                  <div className="h-12 w-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400 shadow-md">
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-serif text-base font-bold text-rose-400">Generation Halted</h4>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed bg-[#19151A]/80 p-3 rounded-xl border border-rose-500/15">
                      {error}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-3">
                      💡 Tip: If you are seeing an API Key issue, ensure your `.env` contains a valid `OPENAI_API_KEY`. If it is a safety block, try rephrasing your description with respectful religious framing.
                    </p>
                  </div>
                </div>
              )}

              {result && result.image_url && (
                <div className="w-full h-full flex flex-col space-y-4 animate-fadeIn">
                  {/* Styled Image Wrapper */}
                  <div className="relative rounded-xl overflow-hidden border border-[#232F52] aspect-square w-full shadow-md bg-black">
                    <img 
                      src={result.image_url} 
                      alt={prompt}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 flex items-end justify-between">
                      <div className="text-left">
                        <span className="bg-[#6C3CE1] text-white text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full">
                          {selectedStyle.replace("_", " ")}
                        </span>
                      </div>
                      <a 
                        href={result.image_url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="bg-slate-900/90 hover:bg-slate-800 text-white rounded-lg p-2 border border-slate-700 shadow-lg transition-all"
                        title="Download full size"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  </div>

                  {/* Safety & Prompt Details */}
                  <div className="text-left bg-[#131A2D] rounded-xl p-3 border border-[#232F52] space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-[#2DD4BF] font-semibold">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Art Safety Shield Confirmed Safe</span>
                    </div>
                    {result.revised_prompt && (
                      <div>
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">
                          AI Revised Prompt (Sacred Framing):
                        </p>
                        <p className="text-[10px] text-slate-400 leading-normal mt-0.5 italic">
                          "{result.revised_prompt.slice(0, 160)}..."
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
