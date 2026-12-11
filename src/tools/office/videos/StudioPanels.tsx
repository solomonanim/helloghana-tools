"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Film,
  Music,
  Type,
  Sparkles,
  Sliders,
  Smile,
  Captions,
  LayoutTemplate,
  Library,
  Upload,
  Plus,
  Trash2,
  Search,
  Download,
  Volume2,
  Eye,
  EyeOff,
  Scissors,
  Diamond,
  ArrowRightLeft,
} from "lucide-react";
import type {
  ColorAdjustments,
  EffectType,
  Keyframe,
  MediaAsset,
  StudioProject,
  TextAnimationType,
  TimelineClip,
  TransitionType,
} from "./types";
import { DEFAULT_COLOR, DEFAULT_TRANSFORM } from "./types";
import {
  exportClipsToSrt,
  parseSrtOrVttToClips,
  synthesizeStockAudioAsset,
} from "./mediaUtils";

export type LeftTabId =
  | "media"
  | "audio"
  | "titles"
  | "transitions"
  | "effects"
  | "filters"
  | "stickers"
  | "captions"
  | "templates"
  | "stock";

export const TITLE_PRESETS: Array<{
  id: string;
  label: string;
  category: string;
  text: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  bgColor: string;
  bgOpacity: number;
  animation: TextAnimationType;
  y?: number;
}> = [
  { id: "basic", label: "Basic Title", category: "Titles", text: "Hello Ghana", fontSize: 64, fontWeight: 700, color: "#ffffff", bgColor: "#000000", bgOpacity: 0, animation: "fade-in" },
  { id: "lower-third", label: "News Lower Third", category: "Lower Thirds", text: "Kwame Mensah — Accra", fontSize: 34, fontWeight: 700, color: "#ffffff", bgColor: "#006b3f", bgOpacity: 0.92, animation: "slide-up", y: 32 },
  { id: "cinema-opener", label: "Cinematic Opener", category: "Openers", text: "A NEW CHAPTER", fontSize: 56, fontWeight: 800, color: "#fcd116", bgColor: "#000000", bgOpacity: 0, animation: "zoom-in" },
  { id: "typewriter-cap", label: "Typewriter Story", category: "Kinetic", text: "Built in Accra, Ghana", fontSize: 44, fontWeight: 600, color: "#f8fafc", bgColor: "#0f172a", bgOpacity: 0.72, animation: "typewriter" },
  { id: "social-callout", label: "Social Callout", category: "Social", text: "FOLLOW FOR MORE", fontSize: 40, fontWeight: 800, color: "#111827", bgColor: "#fcd116", bgOpacity: 0.95, animation: "bounce" },
  { id: "credits", label: "Closing Credits", category: "Credits", text: "Directed & Edited in HelloGhana Studio", fontSize: 30, fontWeight: 500, color: "#e2e8f0", bgColor: "#000000", bgOpacity: 0, animation: "slide-up" },
];

const TRANSITION_PRESETS: Array<{ id: TransitionType; label: string; desc: string }> = [
  { id: "cross-dissolve", label: "Cross Dissolve", desc: "Smooth opacity blend" },
  { id: "fade-black", label: "Fade to Black", desc: "Dip through black" },
  { id: "fade-white", label: "Fade to White", desc: "Bright flash dip" },
  { id: "slide-left", label: "Slide Left", desc: "Push in from right" },
  { id: "slide-right", label: "Slide Right", desc: "Push in from left" },
  { id: "slide-up", label: "Slide Up", desc: "Rise from bottom" },
  { id: "wipe", label: "Linear Wipe", desc: "Horizontal reveal" },
  { id: "zoom", label: "Zoom In", desc: "Dynamic scale reveal" },
  { id: "circle-reveal", label: "Circle Iris", desc: "Radial center reveal" },
];

const EFFECT_PRESETS: Array<{ type: EffectType; label: string; defaultIntensity: number; category: "effect" | "filter" }> = [
  { type: "blur", label: "Gaussian Blur", defaultIntensity: 45, category: "effect" },
  { type: "glow", label: "Dream Glow", defaultIntensity: 50, category: "effect" },
  { type: "vignette", label: "Cinema Vignette", defaultIntensity: 65, category: "effect" },
  { type: "grain", label: "Film Grain", defaultIntensity: 40, category: "effect" },
  { type: "chromatic", label: "Chromatic Split", defaultIntensity: 55, category: "effect" },
  { type: "pixelate", label: "Mosaic Pixelate", defaultIntensity: 45, category: "effect" },
  { type: "cinematic", label: "Cinematic Teal/Gold", defaultIntensity: 85, category: "filter" },
  { type: "vintage", label: "Vintage 1975", defaultIntensity: 80, category: "filter" },
  { type: "bw", label: "Noir B&W", defaultIntensity: 100, category: "filter" },
  { type: "warm", label: "Golden Hour", defaultIntensity: 75, category: "filter" },
  { type: "cool", label: "Arctic Cool", defaultIntensity: 75, category: "filter" },
  { type: "dramatic", label: "High Contrast", defaultIntensity: 85, category: "filter" },
];

const STICKER_PRESETS = [
  "🇬🇭", "✨", "🔥", "🎬", "📣", "⭐", "❤️", "👍", "🚀", "💡", "🎯", "⚡", "🎵", "📍", "✅", "🏆",
];

const STOCK_AUDIO_PRESETS: Array<{
  id: "afrobeat-groove" | "lofi-study" | "cinematic-pad" | "whoosh-sfx" | "pop-sfx";
  label: string;
  category: "Music" | "SFX";
  duration: string;
}> = [
  { id: "afrobeat-groove", label: "Accra Afrobeat Groove", category: "Music", duration: "8s loop" },
  { id: "lofi-study", label: "Lo-Fi Study Keys", category: "Music", duration: "8s loop" },
  { id: "cinematic-pad", label: "Cinematic Ambient Pad", category: "Music", duration: "8s loop" },
  { id: "whoosh-sfx", label: "Transition Whoosh", category: "SFX", duration: "0.7s" },
  { id: "pop-sfx", label: "UI Pop Accent", category: "SFX", duration: "0.35s" },
];

export const STUDIO_TEMPLATES: Array<{
  id: string;
  title: string;
  desc: string;
  aspect: "16:9" | "9:16" | "1:1";
  clips: Array<{ kind: "text" | "shape"; label: string; text?: string; colorHex?: string; duration: number; y?: number }>;
}> = [
  {
    id: "yt-intro",
    title: "YouTube Channel Intro",
    desc: "16:9 • Bold opener + lower third",
    aspect: "16:9",
    clips: [
      { kind: "shape", label: "Emerald Backdrop", colorHex: "#064e3b", duration: 4 },
      { kind: "text", label: "Channel Title", text: "WELCOME BACK", duration: 3, y: -5 },
      { kind: "text", label: "Subtitle", text: "Subscribe for weekly stories", duration: 3, y: 20 },
    ],
  },
  {
    id: "reels-promo",
    title: "Vertical Reels / TikTok Promo",
    desc: "9:16 • Punchy social hook",
    aspect: "9:16",
    clips: [
      { kind: "shape", label: "Dark Gold Canvas", colorHex: "#111827", duration: 5 },
      { kind: "text", label: "Hook Headline", text: "3 THINGS TO KNOW", duration: 2.5, y: -15 },
      { kind: "text", label: "CTA", text: "Save & Share ↓", duration: 2.5, y: 25 },
    ],
  },
  {
    id: "doc-lower-third",
    title: "Documentary Sequence",
    desc: "16:9 • Title card + speaker tag",
    aspect: "16:9",
    clips: [
      { kind: "shape", label: "Charcoal Slate", colorHex: "#0f172a", duration: 6 },
      { kind: "text", label: "Chapter Card", text: "CHAPTER ONE — ACCRA", duration: 3, y: 0 },
      { kind: "text", label: "Speaker Tag", text: "Dr. Ama Boateng • Historian", duration: 3, y: 30 },
    ],
  },
];

interface LeftResourcePanelProps {
  project: StudioProject;
  selectedClip: TimelineClip | null;
  activeTab: LeftTabId;
  onTabChange: (tab: LeftTabId) => void;
  onImportFiles: (files: FileList | File[]) => void;
  onAddMediaToTimeline: (asset: MediaAsset, targetTrackKind?: "video" | "audio" | "overlay") => void;
  onAddTextClip: (preset: (typeof TITLE_PRESETS)[number]) => void;
  onAddStickerClip: (emoji: string) => void;
  onApplyTransitionToSelected: (type: TransitionType) => void;
  onAddEffectToSelected: (type: EffectType, label: string, intensity: number) => void;
  onImportStockAsset: (asset: MediaAsset, addToTimeline: boolean) => void;
  onImportCaptions: (clips: TimelineClip[]) => void;
  onApplyStudioTemplate: (tpl: (typeof STUDIO_TEMPLATES)[number]) => void;
  onOpenRecorder: () => void;
}

export function LeftResourcePanel({
  project,
  selectedClip,
  activeTab,
  onTabChange,
  onImportFiles,
  onAddMediaToTimeline,
  onAddTextClip,
  onAddStickerClip,
  onApplyTransitionToSelected,
  onAddEffectToSelected,
  onImportStockAsset,
  onImportCaptions,
  onApplyStudioTemplate,
  onOpenRecorder,
}: LeftResourcePanelProps) {
  const [search, setSearch] = useState("");
  const [captionDraft, setCaptionDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const srtInputRef = useRef<HTMLInputElement>(null);

  const tabs: Array<{ id: LeftTabId; label: string; icon: React.ReactNode }> = [
    { id: "media", label: "Media", icon: <Film className="w-3.5 h-3.5" /> },
    { id: "audio", label: "Audio", icon: <Music className="w-3.5 h-3.5" /> },
    { id: "titles", label: "Titles", icon: <Type className="w-3.5 h-3.5" /> },
    { id: "transitions", label: "Transitions", icon: <ArrowRightLeft className="w-3.5 h-3.5" /> },
    { id: "effects", label: "Effects", icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: "filters", label: "Filters", icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: "stickers", label: "Stickers", icon: <Smile className="w-3.5 h-3.5" /> },
    { id: "captions", label: "Captions", icon: <Captions className="w-3.5 h-3.5" /> },
    { id: "templates", label: "Templates", icon: <LayoutTemplate className="w-3.5 h-3.5" /> },
    { id: "stock", label: "Stock", icon: <Library className="w-3.5 h-3.5" /> },
  ];

  const q = search.trim().toLowerCase();

  const filteredMedia = useMemo(
    () =>
      project.media.filter((m) =>
        !q ? true : m.name.toLowerCase().includes(q) || m.type.toLowerCase().includes(q)
      ),
    [project.media, q]
  );

  const audioAssets = useMemo(
    () => filteredMedia.filter((m) => m.type === "audio"),
    [filteredMedia]
  );

  const subtitleClips = useMemo(
    () => project.clips.filter((c) => c.type === "subtitle" || c.trackId === "tr-sub"),
    [project.clips]
  );

  const handleSrtUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseSrtOrVttToClips(text, "tr-sub");
    if (parsed.length > 0) onImportCaptions(parsed);
    e.target.value = "";
  };

  const handleExportSrt = () => {
    const srt = exportClipsToSrt(subtitleClips);
    const blob = new Blob([srt || "1\n00:00:00,000 --> 00:00:03,000\nSample caption\n"], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.title || "subtitles"}.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full bg-zinc-950 border-r border-zinc-800/80 text-zinc-100 select-none">
      {/* Vertical Icon Rail */}
      <div className="w-[72px] shrink-0 border-r border-zinc-800/80 flex flex-col py-2 gap-1 overflow-y-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`mx-1.5 py-2 px-1 rounded-lg flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
                active
                  ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              {tab.icon}
              <span className="truncate w-full text-center">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Resource Content */}
      <div className="w-[268px] shrink-0 flex flex-col overflow-hidden">
        <div className="p-2.5 border-b border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h3>
            <div className="flex items-center gap-1">
              <button
                onClick={onOpenRecorder}
                className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 text-[11px] font-medium"
                title="Record Screen, Camera or Voiceover"
              >
                Record
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium flex items-center gap-1"
              >
                <Upload className="w-3 h-3" /> Import
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="video/*,audio/*,image/*,.srt,.vtt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) onImportFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
          {activeTab === "media" && (
            <>
              {filteredMedia.length === 0 ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border border-dashed border-zinc-700 rounded-xl p-5 text-center cursor-pointer hover:border-emerald-500/60 hover:bg-zinc-900/50 transition-colors"
                >
                  <Upload className="w-6 h-6 text-zinc-500 mx-auto mb-2" />
                  <p className="text-xs font-medium text-zinc-300">Import Video, Audio or Images</p>
                  <p className="text-[11px] text-zinc-500 mt-1">MP4, WebM, MOV, MP3, WAV, PNG, JPG</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredMedia.map((asset) => (
                    <div
                      key={asset.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("application/hg-media-id", asset.id);
                      }}
                      className="group bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden hover:border-emerald-500/60 transition-colors"
                    >
                      <div className="aspect-video bg-zinc-950 relative flex items-center justify-center overflow-hidden">
                        {asset.thumbnailUrl ? (
                          <img src={asset.thumbnailUrl} alt={asset.name} className="w-full h-full object-cover" />
                        ) : (
                          <Music className="w-6 h-6 text-emerald-400" />
                        )}
                        <span className="absolute bottom-1 right-1 bg-black/75 text-[10px] px-1 rounded text-zinc-200">
                          {asset.durationSec.toFixed(1)}s
                        </span>
                        <button
                          onClick={() => onAddMediaToTimeline(asset)}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                          title="Add to Timeline"
                        >
                          <span className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold flex items-center gap-1">
                            <Plus className="w-3 h-3" /> Add
                          </span>
                        </button>
                      </div>
                      <div className="p-1.5">
                        <p className="text-[11px] font-medium truncate text-zinc-200">{asset.name}</p>
                        <p className="text-[10px] text-zinc-500 uppercase">{asset.type}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === "audio" && (
            <div className="space-y-2">
              <p className="text-[11px] text-zinc-400">Project Audio & Built-in Synth Tracks</p>
              {audioAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{asset.name}</p>
                    <p className="text-[10px] text-zinc-500">{asset.durationSec.toFixed(1)}s • Imported</p>
                  </div>
                  <button
                    onClick={() => onAddMediaToTimeline(asset, "audio")}
                    className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px]"
                  >
                    + Track
                  </button>
                </div>
              ))}
              {STOCK_AUDIO_PRESETS.filter((p) => !q || p.label.toLowerCase().includes(q)).map((preset) => (
                <div
                  key={preset.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{preset.label}</p>
                    <p className="text-[10px] text-zinc-500">{preset.category} • {preset.duration}</p>
                  </div>
                  <button
                    onClick={() => {
                      const asset = synthesizeStockAudioAsset(preset.id);
                      onImportStockAsset(asset, true);
                    }}
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-emerald-600 text-zinc-200 hover:text-white text-[11px] transition-colors"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "titles" && (
            <div className="space-y-2">
              {TITLE_PRESETS.filter((p) => !q || p.label.toLowerCase().includes(q) || p.text.toLowerCase().includes(q)).map(
                (preset) => (
                  <button
                    key={preset.id}
                    onClick={() => onAddTextClip(preset)}
                    className="w-full text-left bg-zinc-900 hover:bg-zinc-800/90 border border-zinc-800 hover:border-emerald-500/50 rounded-lg p-2.5 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-100">{preset.label}</span>
                      <span className="text-[10px] text-emerald-400">{preset.category}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 truncate">“{preset.text}” • {preset.animation}</p>
                  </button>
                )
              )}
            </div>
          )}

          {activeTab === "transitions" && (
            <div className="space-y-2">
              <div className="text-[11px] text-zinc-400 bg-zinc-900/70 border border-zinc-800 rounded-lg p-2">
                {selectedClip
                  ? `Applying incoming transition to "${selectedClip.name}"`
                  : "Select a clip on the timeline to apply a transition."}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TRANSITION_PRESETS.filter((t) => !q || t.label.toLowerCase().includes(q)).map((tr) => (
                  <button
                    key={tr.id}
                    disabled={!selectedClip}
                    onClick={() => onApplyTransitionToSelected(tr.id)}
                    className="text-left p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-emerald-500/60 disabled:opacity-40 transition-colors"
                  >
                    <p className="text-xs font-medium text-zinc-100">{tr.label}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">{tr.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(activeTab === "effects" || activeTab === "filters") && (
            <div className="space-y-2">
              <div className="text-[11px] text-zinc-400 bg-zinc-900/70 border border-zinc-800 rounded-lg p-2">
                {selectedClip
                  ? `Stack onto "${selectedClip.name}"`
                  : "Select a clip on the timeline first to stack effects/filters."}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {EFFECT_PRESETS.filter(
                  (e) =>
                    e.category === (activeTab === "filters" ? "filter" : "effect") &&
                    (!q || e.label.toLowerCase().includes(q))
                ).map((ef) => (
                  <button
                    key={ef.type}
                    disabled={!selectedClip}
                    onClick={() => onAddEffectToSelected(ef.type, ef.label, ef.defaultIntensity)}
                    className="text-left p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-emerald-500/60 disabled:opacity-40 transition-colors"
                  >
                    <p className="text-xs font-medium text-zinc-100">{ef.label}</p>
                    <p className="text-[10px] text-emerald-400 mt-0.5">+ Apply</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "stickers" && (
            <div className="grid grid-cols-4 gap-2">
              {STICKER_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => onAddStickerClip(emoji)}
                  className="aspect-square rounded-lg bg-zinc-900 border border-zinc-800 hover:border-emerald-500 text-2xl flex items-center justify-center transition-transform hover:scale-105"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {activeTab === "captions" && (
            <div className="space-y-2.5">
              <div className="flex gap-1.5">
                <button
                  onClick={() => srtInputRef.current?.click()}
                  className="flex-1 py-1.5 px-2 rounded bg-zinc-900 border border-zinc-700 hover:border-emerald-500 text-xs flex items-center justify-center gap-1"
                >
                  <Upload className="w-3 h-3" /> Import SRT/VTT
                </button>
                <button
                  onClick={handleExportSrt}
                  className="py-1.5 px-2 rounded bg-zinc-900 border border-zinc-700 hover:border-emerald-500 text-xs flex items-center justify-center gap-1"
                >
                  <Download className="w-3 h-3" /> SRT
                </button>
                <input
                  ref={srtInputRef}
                  type="file"
                  accept=".srt,.vtt,.txt"
                  className="hidden"
                  onChange={handleSrtUpload}
                />
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 space-y-2">
                <textarea
                  rows={2}
                  value={captionDraft}
                  onChange={(e) => setCaptionDraft(e.target.value)}
                  placeholder="Type a caption line to insert at playhead..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded p-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  disabled={!captionDraft.trim()}
                  onClick={() => {
                    onAddTextClip({
                      id: "subtitle",
                      label: "Subtitle",
                      category: "Captions",
                      text: captionDraft.trim(),
                      fontSize: 34,
                      fontWeight: 600,
                      color: "#ffffff",
                      bgColor: "#000000",
                      bgOpacity: 0.72,
                      animation: "none",
                      y: 38,
                    });
                    setCaptionDraft("");
                  }}
                  className="w-full py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-medium text-white"
                >
                  + Insert Caption at Playhead
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] text-zinc-400">Timeline Captions ({subtitleClips.length})</p>
                {subtitleClips.map((c) => (
                  <div key={c.id} className="bg-zinc-900 border border-zinc-800 rounded p-1.5 text-[11px]">
                    <span className="text-emerald-400 font-mono mr-1.5">{c.startTimeSec.toFixed(1)}s</span>
                    <span className="text-zinc-200">{c.textStyle?.text || c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "templates" && (
            <div className="space-y-2">
              {STUDIO_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 space-y-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">{tpl.title}</p>
                    <p className="text-[11px] text-zinc-400">{tpl.desc}</p>
                  </div>
                  <button
                    onClick={() => onApplyStudioTemplate(tpl)}
                    className="w-full py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-medium transition-colors"
                  >
                    Load Template onto Timeline
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "stock" && (
            <div className="space-y-2">
              <p className="text-[11px] text-zinc-400">Royalty-Free Synthesized Audio & Sound FX</p>
              {STOCK_AUDIO_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-medium">{preset.label}</p>
                    <p className="text-[10px] text-zinc-500">CC0 Synthesized • {preset.duration}</p>
                  </div>
                  <button
                    onClick={() => onImportStockAsset(synthesizeStockAudioAsset(preset.id), true)}
                    className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px]"
                  >
                    Use
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface RightInspectorPanelProps {
  clip: TimelineClip | null;
  playheadSec: number;
  onUpdateClip: (clipId: string, updater: (prev: TimelineClip) => TimelineClip) => void;
  onDeleteClip: (clipId: string) => void;
  onDuplicateClip: (clipId: string) => void;
  onSplitClip: (clipId: string) => void;
}

export function RightInspectorPanel({
  clip,
  playheadSec,
  onUpdateClip,
  onDeleteClip,
  onDuplicateClip,
  onSplitClip,
}: RightInspectorPanelProps) {
  const [section, setSection] = useState<"transform" | "color" | "audio" | "text" | "keying" | "keyframes">("transform");

  if (!clip) {
    return (
      <div className="w-[290px] shrink-0 bg-zinc-950 border-l border-zinc-800/80 p-4 flex flex-col items-center justify-center text-center text-zinc-500">
        <Sliders className="w-7 h-7 mb-2 text-zinc-600" />
        <p className="text-xs font-medium text-zinc-300">No Clip Selected</p>
        <p className="text-[11px] mt-1">
          Click any clip on the timeline to inspect Transform, Color, Effects, Audio, Text, Chroma Key, or Keyframes.
        </p>
      </div>
    );
  }

  const transform = clip.transform || DEFAULT_TRANSFORM;
  const color = clip.color || DEFAULT_COLOR;
  const localTime = Math.max(0, Math.min(clip.durationSec, playheadSec - clip.startTimeSec));

  const setTransform = (patch: Partial<typeof transform>) => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      transform: { ...(prev.transform || DEFAULT_TRANSFORM), ...patch },
    }));
  };

  const setColor = (patch: Partial<ColorAdjustments>) => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      color: { ...(prev.color || DEFAULT_COLOR), ...patch },
    }));
  };

  const addKeyframe = (property: string, value: number) => {
    onUpdateClip(clip.id, (prev) => {
      const map = { ...(prev.keyframes || {}) };
      const list = (map[property] || []).filter((k) => Math.abs(k.timeOffsetSec - localTime) >= 0.05);
      const next: Keyframe = {
        id: `kf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timeOffsetSec: Number(localTime.toFixed(2)),
        value,
        easing: "ease-in-out",
      };
      map[property] = [...list, next].sort((a, b) => a.timeOffsetSec - b.timeOffsetSec);
      return { ...prev, keyframes: map };
    });
  };

  const keyframeEntries = Object.entries(clip.keyframes || {}).flatMap(([prop, list]) =>
    list.map((kf) => ({ prop, kf }))
  );

  return (
    <div className="w-[290px] shrink-0 bg-zinc-950 border-l border-zinc-800/80 flex flex-col text-zinc-100 overflow-hidden">
      {/* Header */}
      <div className="p-2.5 border-b border-zinc-800/80 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold truncate">{clip.name}</p>
          <p className="text-[10px] text-zinc-500 uppercase">
            {clip.type} • {clip.durationSec.toFixed(2)}s
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSplitClip(clip.id)}
            className="p-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
            title="Split at Playhead (S)"
          >
            <Scissors className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDuplicateClip(clip.id)}
            className="p-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-[10px] font-medium"
            title="Duplicate Clip"
          >
            Dup
          </button>
          <button
            onClick={() => onDeleteClip(clip.id)}
            className="p-1.5 rounded bg-rose-950/60 hover:bg-rose-600 text-rose-300 hover:text-white"
            title="Delete Clip"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inspector Tabs */}
      <div className="flex flex-wrap gap-1 p-1.5 border-b border-zinc-800/80 bg-zinc-900/40">
        {(
          [
            { id: "transform", label: "Transform" },
            { id: "color", label: "Color/FX" },
            { id: "audio", label: "Audio" },
            ...(clip.type === "text" || clip.type === "subtitle"
              ? [{ id: "text", label: "Text" }]
              : []),
            { id: "keying", label: "Key/Mask" },
            { id: "keyframes", label: "Keyframes" },
          ] as Array<{ id: typeof section; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setSection(t.id)}
            className={`px-2 py-1 rounded text-[11px] font-medium ${
              section === t.id ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {section === "transform" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-zinc-400 flex items-center justify-between">
                  Pos X ({transform.x}%)
                  <button onClick={() => addKeyframe("x", transform.x)} title="Add Keyframe" className="text-amber-400 hover:text-amber-300">
                    <Diamond className="w-3 h-3" />
                  </button>
                </span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={transform.x}
                  onChange={(e) => setTransform({ x: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-zinc-400 flex items-center justify-between">
                  Pos Y ({transform.y}%)
                  <button onClick={() => addKeyframe("y", transform.y)} title="Add Keyframe" className="text-amber-400 hover:text-amber-300">
                    <Diamond className="w-3 h-3" />
                  </button>
                </span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={transform.y}
                  onChange={(e) => setTransform({ y: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400 flex items-center justify-between">
                Scale ({Math.round(transform.scale * 100)}%)
                <button onClick={() => addKeyframe("scale", transform.scale)} title="Add Keyframe" className="text-amber-400">
                  <Diamond className="w-3 h-3" />
                </button>
              </span>
              <input
                type="range"
                min={0.1}
                max={3}
                step={0.05}
                value={transform.scale}
                onChange={(e) => setTransform({ scale: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400 flex items-center justify-between">
                Rotation ({transform.rotation}°)
                <button onClick={() => addKeyframe("rotation", transform.rotation)} title="Add Keyframe" className="text-amber-400">
                  <Diamond className="w-3 h-3" />
                </button>
              </span>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={transform.rotation}
                onChange={(e) => setTransform({ rotation: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400 flex items-center justify-between">
                Opacity ({Math.round(transform.opacity * 100)}%)
                <button onClick={() => addKeyframe("opacity", transform.opacity)} title="Add Keyframe" className="text-amber-400">
                  <Diamond className="w-3 h-3" />
                </button>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={transform.opacity}
                onChange={(e) => setTransform({ opacity: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400">Speed ({clip.speed}x)</span>
              <input
                type="range"
                min={0.25}
                max={4}
                step={0.25}
                value={clip.speed}
                onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, speed: Number(e.target.value) }))}
                className="w-full accent-emerald-500"
              />
            </label>

            <div className="flex gap-2">
              <button
                onClick={() => setTransform({ flipH: !transform.flipH })}
                className={`flex-1 py-1.5 rounded border text-[11px] ${
                  transform.flipH ? "border-emerald-500 bg-emerald-600/20 text-emerald-300" : "border-zinc-800 bg-zinc-900"
                }`}
              >
                Flip H
              </button>
              <button
                onClick={() => setTransform({ flipV: !transform.flipV })}
                className={`flex-1 py-1.5 rounded border text-[11px] ${
                  transform.flipV ? "border-emerald-500 bg-emerald-600/20 text-emerald-300" : "border-zinc-800 bg-zinc-900"
                }`}
              >
                Flip V
              </button>
              <button
                onClick={() => setTransform({ ...DEFAULT_TRANSFORM })}
                className="px-2.5 py-1.5 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-[11px]"
              >
                Reset
              </button>
            </div>

            {clip.transitionIn && (
              <div className="p-2 rounded bg-zinc-900 border border-zinc-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-emerald-400">
                    Transition: {clip.transitionIn.type}
                  </span>
                  <button
                    onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, transitionIn: undefined }))}
                    className="text-[10px] text-rose-400 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.1}
                  value={clip.transitionIn.durationSec}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) =>
                      p.transitionIn ? { ...p, transitionIn: { ...p.transitionIn, durationSec: Number(e.target.value) } } : p
                    )
                  }
                  className="w-full accent-emerald-500"
                />
              </div>
            )}
          </>
        )}

        {section === "color" && (
          <div className="space-y-2.5">
            {(
              [
                ["brightness", "Brightness", -100, 100, 5],
                ["contrast", "Contrast", -100, 100, 5],
                ["saturation", "Saturation", -100, 100, 5],
                ["hue", "Hue Shift", -180, 180, 5],
                ["temperature", "Temperature", -100, 100, 5],
                ["vignette", "Vignette", 0, 100, 5],
              ] as const
            ).map(([key, label, min, max, step]) => (
              <label key={key} className="block space-y-1">
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>{label}</span>
                  <span>{color[key]}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={color[key]}
                  onChange={(e) => setColor({ [key]: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </label>
            ))}

            <button
              onClick={() => setColor({ ...DEFAULT_COLOR })}
              className="w-full py-1.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-[11px]"
            >
              Reset Color Grading
            </button>

            <div className="pt-2 border-t border-zinc-800 space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-300">Active Effects ({clip.effects.length})</p>
              {clip.effects.map((ef) => (
                <div key={ef.id} className="bg-zinc-900 border border-zinc-800 rounded p-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] capitalize">{ef.label}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          onUpdateClip(clip.id, (p) => ({
                            ...p,
                            effects: p.effects.map((x) => (x.id === ef.id ? { ...x, enabled: !x.enabled } : x)),
                          }))
                        }
                        className="text-zinc-400 hover:text-white"
                      >
                        {ef.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() =>
                          onUpdateClip(clip.id, (p) => ({
                            ...p,
                            effects: p.effects.filter((x) => x.id !== ef.id),
                          }))
                        }
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={ef.intensity}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((x) =>
                          x.id === ef.id ? { ...x, intensity: Number(e.target.value) } : x
                        ),
                      }))
                    }
                    className="w-full accent-emerald-500"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "audio" && (
          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Volume ({Math.round(clip.volume * 100)}%)</span>
                <button onClick={() => addKeyframe("volume", clip.volume)} className="text-amber-400">
                  <Diamond className="w-3 h-3" />
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={clip.volume}
                onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, volume: Number(e.target.value) }))}
                className="w-full accent-emerald-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400">Fade In ({clip.fadeInSec.toFixed(1)}s)</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.1}
                value={clip.fadeInSec}
                onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, fadeInSec: Number(e.target.value) }))}
                className="w-full accent-emerald-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400">Fade Out ({clip.fadeOutSec.toFixed(1)}s)</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.1}
                value={clip.fadeOutSec}
                onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, fadeOutSec: Number(e.target.value) }))}
                className="w-full accent-emerald-500"
              />
            </label>

            <button
              onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, muted: !p.muted }))}
              className={`w-full py-2 rounded border text-xs font-medium flex items-center justify-center gap-1.5 ${
                clip.muted ? "border-rose-500 bg-rose-600/20 text-rose-300" : "border-zinc-800 bg-zinc-900"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" /> {clip.muted ? "Clip Muted (Click to Unmute)" : "Mute Clip"}
            </button>
          </div>
        )}

        {section === "text" && clip.textStyle && (
          <div className="space-y-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400">Text Content</span>
              <textarea
                rows={3}
                value={clip.textStyle.text}
                onChange={(e) =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    textStyle: { ...p.textStyle!, text: e.target.value },
                  }))
                }
                className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-zinc-400">Size</span>
                <input
                  type="number"
                  min={14}
                  max={180}
                  value={clip.textStyle.fontSize}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: { ...p.textStyle!, fontSize: Number(e.target.value) },
                    }))
                  }
                  className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-zinc-400">Text Color</span>
                <input
                  type="color"
                  value={clip.textStyle.color}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: { ...p.textStyle!, color: e.target.value },
                    }))
                  }
                  className="w-full h-7 bg-zinc-900 border border-zinc-800 rounded"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-zinc-400">Animation</span>
              <select
                value={clip.textStyle.animation}
                onChange={(e) =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    textStyle: { ...p.textStyle!, animation: e.target.value as TextAnimationType },
                  }))
                }
                className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1.5 text-xs"
              >
                <option value="none">None</option>
                <option value="fade-in">Fade In</option>
                <option value="slide-up">Slide Up</option>
                <option value="zoom-in">Zoom In</option>
                <option value="typewriter">Typewriter</option>
                <option value="bounce">Bounce</option>
              </select>
            </label>
          </div>
        )}

        {section === "keying" && (
          <div className="space-y-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Chroma Key (Green Screen)</span>
                <input
                  type="checkbox"
                  checked={Boolean(clip.chromaKey?.enabled)}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      chromaKey: {
                        enabled: e.target.checked,
                        keyColor: p.chromaKey?.keyColor || "#00b140",
                        tolerance: p.chromaKey?.tolerance ?? 35,
                      },
                    }))
                  }
                />
              </div>
              {clip.chromaKey?.enabled && (
                <>
                  <label className="flex items-center justify-between text-[11px] text-zinc-400">
                    Key Color
                    <input
                      type="color"
                      value={clip.chromaKey.keyColor}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          chromaKey: { ...p.chromaKey!, keyColor: e.target.value },
                        }))
                      }
                      className="w-10 h-6 bg-transparent"
                    />
                  </label>
                  <label className="block text-[11px] text-zinc-400">
                    Tolerance ({clip.chromaKey.tolerance}%)
                    <input
                      type="range"
                      min={5}
                      max={90}
                      step={2}
                      value={clip.chromaKey.tolerance}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          chromaKey: { ...p.chromaKey!, tolerance: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-emerald-500"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 space-y-2">
              <span className="text-xs font-medium block">Shape Mask</span>
              <select
                value={clip.mask?.type || "none"}
                onChange={(e) =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    mask: {
                      type: e.target.value as "none" | "rect" | "circle",
                      invert: p.mask?.invert ?? false,
                    },
                  }))
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs"
              >
                <option value="none">No Mask</option>
                <option value="rect">Rectangle Mask</option>
                <option value="circle">Circle / Ellipse Mask</option>
              </select>
            </div>
          </div>
        )}

        {section === "keyframes" && (
          <div className="space-y-2">
            <p className="text-[11px] text-zinc-400">
              Playhead inside clip: <span className="text-amber-400 font-mono">{localTime.toFixed(2)}s</span>
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => addKeyframe("x", transform.x)}
                className="py-1.5 px-2 rounded bg-zinc-900 border border-zinc-800 hover:border-amber-500 text-[11px]"
              >
                + Key Pos X
              </button>
              <button
                onClick={() => addKeyframe("y", transform.y)}
                className="py-1.5 px-2 rounded bg-zinc-900 border border-zinc-800 hover:border-amber-500 text-[11px]"
              >
                + Key Pos Y
              </button>
              <button
                onClick={() => addKeyframe("scale", transform.scale)}
                className="py-1.5 px-2 rounded bg-zinc-900 border border-zinc-800 hover:border-amber-500 text-[11px]"
              >
                + Key Scale
              </button>
              <button
                onClick={() => addKeyframe("opacity", transform.opacity)}
                className="py-1.5 px-2 rounded bg-zinc-900 border border-zinc-800 hover:border-amber-500 text-[11px]"
              >
                + Key Opacity
              </button>
            </div>
            <div className="space-y-1 pt-2 border-t border-zinc-800">
              {keyframeEntries.length === 0 ? (
                <p className="text-[11px] text-zinc-500">No keyframes yet. Move playhead and click a property above.</p>
              ) : (
                keyframeEntries.map(({ prop, kf }) => (
                  <div key={kf.id} className="flex items-center justify-between bg-zinc-900 rounded p-1.5 text-[11px]">
                    <span>
                      <strong className="text-amber-400">{prop}</strong> @ {kf.timeOffsetSec}s → {kf.value.toFixed(2)}
                    </span>
                    <button
                      onClick={() =>
                        onUpdateClip(clip.id, (p) => {
                          const map = { ...(p.keyframes || {}) };
                          map[prop] = (map[prop] || []).filter((k) => k.id !== kf.id);
                          return { ...p, keyframes: map };
                        })
                      }
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
