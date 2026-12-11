"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Redo2,
  Scissors,
  Copy,
  ClipboardPaste,
  Trash2,
  Download,
  Upload,
  Video,
  Maximize2,
  Minimize2,
  Keyboard,
  Camera,
  Grid,
  Scan,
  Repeat,
  Magnet,
  Flag,
  Plus,
  Volume2,
  VolumeX,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
  X,
  Sparkles,
  FileText,
  ArrowLeft,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import {
  VideosHome,
  VIDEO_TEMPLATES,
  type SavedVideoProject,
  type VideoScene,
} from "./videos/VideosHome";
import {
  createDefaultTracks,
  DEFAULT_COLOR,
  DEFAULT_TRANSFORM,
  RESOLUTION_MAP,
  type AspectRatioId,
  type EffectType,
  type MediaAsset,
  type ResolutionId,
  type StudioProject,
  type TimelineClip,
  type TimelineTrack,
  type TransitionType,
} from "./videos/types";
import { inspectMediaFile } from "./videos/mediaUtils";
import { renderTimelineFrame } from "./videos/compositor";
import { exportProjectToVideo } from "./videos/exportEngine";
import { RecorderModal } from "./videos/RecorderModal";
import { LeftResourcePanel, RightInspectorPanel, type LeftTabId } from "./videos/StudioPanels";

const STUDIO_STORAGE_KEY = "hg_video_studio_projects_v1";
const HOME_STORAGE_KEY = "hg_videos_projects";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatTimecode(sec: number, fps = 30) {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * fps);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
}

function createBlankStudioProject(title = "Untitled Video", initialClips: TimelineClip[] = []): StudioProject {
  const now = Date.now();
  return {
    id: makeId("proj"),
    title,
    createdAt: now,
    updatedAt: now,
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 30,
    tracks: createDefaultTracks(),
    clips: initialClips,
    media: [],
    markers: [],
  };
}

function legacySceneToClips(scenes: VideoScene[]): TimelineClip[] {
  let cursor = 0;
  const clips: TimelineClip[] = [];
  for (const s of scenes) {
    const dur = Math.max(2, s.durationSec || 4);
    clips.push({
      id: makeId("clip"),
      trackId: "tr-v1",
      type: "shape",
      name: s.title || "Scene",
      startTimeSec: cursor,
      durationSec: dur,
      trimStartSec: 0,
      sourceDurationSec: dur,
      speed: 1,
      volume: 1,
      muted: false,
      fadeInSec: 0,
      fadeOutSec: 0,
      colorHex: s.bg || "#064e3b",
      transform: { ...DEFAULT_TRANSFORM },
      color: { ...DEFAULT_COLOR },
      effects: [],
      keyframes: {},
    });
    if (s.title || s.subtitle) {
      clips.push({
        id: makeId("txt"),
        trackId: "tr-text",
        type: "text",
        name: s.title || "Title",
        startTimeSec: cursor,
        durationSec: dur,
        trimStartSec: 0,
        sourceDurationSec: dur,
        speed: 1,
        volume: 1,
        muted: false,
        fadeInSec: 0,
        fadeOutSec: 0,
        textStyle: {
          text: s.title,
          subtitle: s.subtitle,
          fontFamily: "Inter, sans-serif",
          fontSize: 48,
          fontWeight: 700,
          italic: false,
          color: "#ffffff",
          bgColor: "#000000",
          bgOpacity: 0,
          align: "center",
          letterSpacing: 0,
          borderRadius: 12,
          shadow: true,
          animation: "fade-in",
        },
        transform: { ...DEFAULT_TRANSFORM },
        color: { ...DEFAULT_COLOR },
        effects: [],
        keyframes: {},
      });
    }
    cursor += dur;
  }
  return clips;
}

export default function VideosStudioTool({ onRegisterBackHandler }: ToolWorkspaceProps) {
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "editor">("home");
  const [saveStatus, setSaveStatus] = useState<"Saved" | "Saving...">("Saved");

  // History stacks for Undo/Redo
  const [undoStack, setUndoStack] = useState<StudioProject[]>([]);
  const [redoStack, setRedoStack] = useState<StudioProject[]>([]);

  // Editor state
  const [leftTab, setLeftTab] = useState<LeftTabId>("media");
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [clipboardClip, setClipboardClip] = useState<TimelineClip | null>(null);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopPlayback, setLoopPlayback] = useState(false);
  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [showGridGuides, setShowGridGuides] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [pxPerSec, setPxPerSec] = useState(48);
  const [inPointSec, setInPointSec] = useState<number | null>(null);
  const [outPointSec, setOutPointSec] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Modals
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [homeModal, setHomeModal] = useState<null | "templates" | "ai-video" | "docs-to-video">(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [docsText, setDocsText] = useState("");

  // Export state
  const [exportRes, setExportRes] = useState<ResolutionId>("720p");
  const [exportFps, setExportFps] = useState(30);
  const [exportBitrateMbps, setExportBitrateMbps] = useState(5);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportStage, setExportStage] = useState("");
  const [exportEta, setExportEta] = useState(0);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedName, setExportedName] = useState("export.webm");
  const exportAbortRef = useRef<AbortController | null>(null);

  // Refs for canvas & media elements
  const studioRootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visualElementsRef = useRef<Map<string, HTMLVideoElement | HTMLImageElement>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const topFileInputRef = useRef<HTMLInputElement>(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);

  // Drag state on timeline
  const dragRef = useRef<{
    mode: "move" | "trim-left" | "trim-right" | "scrub";
    clipId?: string;
    startX: number;
    origStartSec?: number;
    origDurationSec?: number;
    origTrimStartSec?: number;
  } | null>(null);

  // Load saved projects on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StudioProject[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProjects(parsed);
          return;
        }
      }
      const legacyRaw = localStorage.getItem(HOME_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as SavedVideoProject[];
        if (Array.isArray(legacy) && legacy.length > 0) {
          const migrated = legacy.map((lp) => {
            const p = createBlankStudioProject(lp.title, legacySceneToClips(lp.scenes || []));
            p.id = lp.id;
            p.updatedAt = typeof lp.updatedAt === "number" ? lp.updatedAt : Date.now();
            return p;
          });
          setProjects(migrated);
        }
      }
    } catch {
      // ignore corrupt storage
    }
  }, []);

  // Persist projects
  const persistProjects = useCallback((next: StudioProject[]) => {
    setSaveStatus("Saving...");
    setProjects(next);
    try {
      localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(next));
      const homeSummaries: SavedVideoProject[] = next.map((p) => ({
        id: p.id,
        title: p.title,
        updatedAt: p.updatedAt,
        scenes: p.clips.slice(0, 4).map((c, i) => ({
          id: c.id,
          title: c.name || `Clip ${i + 1}`,
          subtitle: c.textStyle?.text || "",
          script: c.textStyle?.text || "",
          durationSec: Math.round(c.durationSec),
          bg: c.colorHex || "#064e3b",
          accent: "#fcd116",
          textColor: "#ffffff",
          avatarMode: "none",
        })),
      }));
      localStorage.setItem(HOME_STORAGE_KEY, JSON.stringify(homeSummaries));
    } catch {
      // ignore quota error
    }
    setTimeout(() => setSaveStatus("Saved"), 250);
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeId) || null,
    [projects, activeId]
  );

  const selectedClip = useMemo(
    () => activeProject?.clips.find((c) => c.id === selectedClipId) || null,
    [activeProject, selectedClipId]
  );

  const projectDurationSec = useMemo(() => {
    if (!activeProject || activeProject.clips.length === 0) return 15;
    const maxEnd = Math.max(...activeProject.clips.map((c) => c.startTimeSec + c.durationSec));
    return Math.max(10, Math.ceil(maxEnd + 4));
  }, [activeProject]);

  // Register back handler for outer app shell
  useEffect(() => {
    if (!onRegisterBackHandler) return;
    if (view === "editor") {
      return onRegisterBackHandler(() => {
        setIsPlaying(false);
        setView("home");
        return true;
      });
    }
    return undefined;
  }, [view, onRegisterBackHandler]);

  // Helper to update active project with Undo support
  const mutateProject = useCallback(
    (updater: (prev: StudioProject) => StudioProject, recordUndo = true) => {
      if (!activeProject) return;
      if (recordUndo) {
        setUndoStack((s) => [...s.slice(-29), activeProject]);
        setRedoStack([]);
      }
      const updated = { ...updater(activeProject), updatedAt: Date.now() };
      persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
    },
    [activeProject, projects, persistProjects]
  );

  const handleUndo = useCallback(() => {
    if (!activeProject || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, activeProject]);
    persistProjects(projects.map((p) => (p.id === prev.id ? prev : p)));
  }, [activeProject, undoStack, projects, persistProjects]);

  const handleRedo = useCallback(() => {
    if (!activeProject || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, activeProject]);
    persistProjects(projects.map((p) => (p.id === next.id ? next : p)));
  }, [activeProject, redoStack, projects, persistProjects]);

  // Sync HTML5 media elements for project assets
  useEffect(() => {
    if (!activeProject) return;
    for (const asset of activeProject.media) {
      if (asset.type === "video" && !visualElementsRef.current.has(asset.id)) {
        const v = document.createElement("video");
        v.src = asset.url;
        v.preload = "auto";
        v.playsInline = true;
        v.crossOrigin = "anonymous";
        visualElementsRef.current.set(asset.id, v);
      } else if (asset.type === "image" && !visualElementsRef.current.has(asset.id)) {
        const img = new Image();
        img.src = asset.url;
        img.crossOrigin = "anonymous";
        visualElementsRef.current.set(asset.id, img);
      } else if (asset.type === "audio" && !audioElementsRef.current.has(asset.id)) {
        const a = new Audio(asset.url);
        a.preload = "auto";
        audioElementsRef.current.set(asset.id, a);
      }
    }
  }, [activeProject]);

  // Import files handler
  const handleImportFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      const assets: MediaAsset[] = [];
      for (const f of list) {
        if (f.name.endsWith(".srt") || f.name.endsWith(".vtt")) continue;
        try {
          const asset = await inspectMediaFile(f);
          assets.push(asset);
        } catch {
          // skip unreadable
        }
      }
      if (assets.length === 0) return;
      if (view === "home" || !activeProject) {
        const newProj = createBlankStudioProject(assets[0].name.replace(/\.[^.]+$/, ""), []);
        newProj.media = assets;
        const first = assets[0];
        newProj.clips.push({
          id: makeId("clip"),
          trackId: first.type === "audio" ? "tr-a1" : "tr-v1",
          type: first.type,
          mediaId: first.id,
          name: first.name,
          startTimeSec: 0,
          durationSec: first.durationSec,
          trimStartSec: 0,
          sourceDurationSec: first.durationSec,
          speed: 1,
          volume: 1,
          muted: false,
          fadeInSec: 0,
          fadeOutSec: 0,
          transform: { ...DEFAULT_TRANSFORM },
          color: { ...DEFAULT_COLOR },
          effects: [],
          keyframes: {},
        });
        persistProjects([newProj, ...projects]);
        setActiveId(newProj.id);
        setView("editor");
      } else {
        mutateProject((p) => ({ ...p, media: [...p.media, ...assets] }));
      }
    },
    [view, activeProject, projects, persistProjects, mutateProject]
  );

  const addMediaToTimeline = useCallback(
    (asset: MediaAsset, targetKind?: "video" | "audio" | "overlay", atSec?: number) => {
      if (!activeProject) return;
      const trackId =
        targetKind === "audio" || asset.type === "audio"
          ? "tr-a1"
          : targetKind === "overlay"
            ? "tr-v2"
            : "tr-v1";
      const trackClips = activeProject.clips.filter((c) => c.trackId === trackId);
      const defaultStart =
        atSec ?? (trackClips.length > 0 ? Math.max(...trackClips.map((c) => c.startTimeSec + c.durationSec)) : playheadSec);

      const newClip: TimelineClip = {
        id: makeId("clip"),
        trackId,
        type: asset.type,
        mediaId: asset.id,
        name: asset.name,
        startTimeSec: Number(defaultStart.toFixed(2)),
        durationSec: asset.durationSec,
        trimStartSec: 0,
        sourceDurationSec: asset.durationSec,
        speed: 1,
        volume: 1,
        muted: false,
        fadeInSec: 0,
        fadeOutSec: 0,
        transform: { ...DEFAULT_TRANSFORM },
        color: { ...DEFAULT_COLOR },
        effects: [],
        keyframes: {},
      };
      mutateProject((p) => ({ ...p, clips: [...p.clips, newClip] }));
      setSelectedClipId(newClip.id);
    },
    [activeProject, playheadSec, mutateProject]
  );

  // Render current canvas frame
  const drawFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !activeProject) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      renderTimelineFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        timeSec,
        project: activeProject,
        mediaElements: visualElementsRef.current,
        safeGuides: showSafeGuides,
        gridGuides: showGridGuides,
      });
    },
    [activeProject, showSafeGuides, showGridGuides]
  );

  // Sync video/audio elements to current playhead
  const syncMediaToTime = useCallback(
    (timeSec: number, playing: boolean) => {
      if (!activeProject) return;
      const hasSolo = activeProject.tracks.some((t) => t.solo);
      for (const clip of activeProject.clips) {
        if (!clip.mediaId) continue;
        const el =
          audioElementsRef.current.get(clip.mediaId) ||
          visualElementsRef.current.get(clip.mediaId);
        if (!el || el instanceof HTMLImageElement) continue;
        const track = activeProject.tracks.find((t) => t.id === clip.trackId);
        const active = timeSec >= clip.startTimeSec && timeSec <= clip.startTimeSec + clip.durationSec;

        if (active && (!track?.hidden || el instanceof HTMLAudioElement)) {
          const targetMediaTime = clip.trimStartSec + (timeSec - clip.startTimeSec) * clip.speed;
          if (Math.abs(el.currentTime - targetMediaTime) > (playing ? 0.25 : 0.04)) {
            try {
              el.currentTime = Math.max(0, Math.min(el.duration || 9999, targetMediaTime));
            } catch {
              // ignore unready media
            }
          }
          el.playbackRate = Math.max(0.25, Math.min(4, clip.speed * Math.abs(playbackRate)));
          const trackAllowed = !track?.muted && (!hasSolo || Boolean(track?.solo));
          const local = timeSec - clip.startTimeSec;
          let fade = 1;
          if (clip.fadeInSec > 0 && local < clip.fadeInSec) fade *= local / clip.fadeInSec;
          if (clip.fadeOutSec > 0 && clip.durationSec - local < clip.fadeOutSec) {
            fade *= Math.max(0, (clip.durationSec - local) / clip.fadeOutSec);
          }
          el.muted = Boolean(clip.muted) || !trackAllowed;
          el.volume = Math.max(0, Math.min(1, clip.volume * (track?.volume ?? 1) * fade));

          if (playing && el.paused) {
            el.play().catch(() => {});
          } else if (!playing && !el.paused) {
            el.pause();
          }
        } else if (!el.paused) {
          el.pause();
        }
      }
    },
    [activeProject, playbackRate]
  );

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      syncMediaToTime(playheadSec, false);
      drawFrame(playheadSec);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * playbackRate;
      last = now;
      setPlayheadSec((prev) => {
        let next = prev + dt;
        const endLimit = outPointSec ?? projectDurationSec;
        const startLimit = inPointSec ?? 0;
        if (next >= endLimit) {
          if (loopPlayback) {
            next = startLimit;
          } else {
            setIsPlaying(false);
            return endLimit;
          }
        }
        if (next < 0) next = 0;
        syncMediaToTime(next, true);
        drawFrame(next);
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, playbackRate, loopPlayback, projectDurationSec, inPointSec, outPointSec, drawFrame, syncMediaToTime]);

  useEffect(() => {
    if (!isPlaying) {
      drawFrame(playheadSec);
    }
  }, [activeProject, playheadSec, showSafeGuides, showGridGuides, isPlaying, drawFrame]);

  // Clip actions
  const splitClipAtPlayhead = useCallback(
    (clipId: string) => {
      if (!activeProject) return;
      const clip = activeProject.clips.find((c) => c.id === clipId);
      if (!clip) return;
      if (playheadSec <= clip.startTimeSec + 0.08 || playheadSec >= clip.startTimeSec + clip.durationSec - 0.08) return;
      const leftDur = playheadSec - clip.startTimeSec;
      const rightDur = clip.durationSec - leftDur;
      const left: TimelineClip = { ...clip, durationSec: Number(leftDur.toFixed(2)) };
      const right: TimelineClip = {
        ...clip,
        id: makeId("clip"),
        startTimeSec: Number(playheadSec.toFixed(2)),
        durationSec: Number(rightDur.toFixed(2)),
        trimStartSec: Number((clip.trimStartSec + leftDur * clip.speed).toFixed(2)),
      };
      mutateProject((p) => ({
        ...p,
        clips: p.clips.flatMap((c) => (c.id === clipId ? [left, right] : [c])),
      }));
      setSelectedClipId(right.id);
    },
    [activeProject, playheadSec, mutateProject]
  );

  const deleteClip = useCallback(
    (clipId: string) => {
      mutateProject((p) => ({ ...p, clips: p.clips.filter((c) => c.id !== clipId) }));
      if (selectedClipId === clipId) setSelectedClipId(null);
    },
    [mutateProject, selectedClipId]
  );

  const duplicateClip = useCallback(
    (clipId: string) => {
      if (!activeProject) return;
      const clip = activeProject.clips.find((c) => c.id === clipId);
      if (!clip) return;
      const copy: TimelineClip = {
        ...clip,
        id: makeId("clip"),
        startTimeSec: Number((clip.startTimeSec + clip.durationSec).toFixed(2)),
        name: `${clip.name} (Copy)`,
      };
      mutateProject((p) => ({ ...p, clips: [...p.clips, copy] }));
      setSelectedClipId(copy.id);
    },
    [activeProject, mutateProject]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (view !== "editor") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const mod = e.metaKey || e.ctrlKey;

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === "k") {
        setIsPlaying(false);
      } else if (e.key.toLowerCase() === "l") {
        setPlaybackRate((r) => (r < 2 ? 2 : 1));
        setIsPlaying(true);
      } else if (e.key.toLowerCase() === "j") {
        setPlayheadSec((t) => Math.max(0, t - 2));
      } else if (e.key.toLowerCase() === "s" && !mod) {
        if (selectedClipId) splitClipAtPlayhead(selectedClipId);
      } else if (e.key.toLowerCase() === "i" && !mod) {
        setInPointSec(playheadSec);
      } else if (e.key.toLowerCase() === "o" && !mod) {
        setOutPointSec(playheadSec);
      } else if (e.key.toLowerCase() === "m" && !mod) {
        mutateProject((p) => ({
          ...p,
          markers: [
            ...p.markers,
            { id: makeId("m"), timeSec: Number(playheadSec.toFixed(2)), label: `Marker ${p.markers.length + 1}`, color: "#f59e0b" },
          ],
        }));
      } else if (e.key.toLowerCase() === "f" && !mod) {
        if (!document.fullscreenElement) {
          studioRootRef.current?.requestFullscreen?.().catch(() => {});
          setIsFullscreen(true);
        } else {
          document.exitFullscreen?.().catch(() => {});
          setIsFullscreen(false);
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedClipId) deleteClip(selectedClipId);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const step = 1 / (activeProject?.fps || 30);
        setPlayheadSec((t) => Math.max(0, t - step));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const step = 1 / (activeProject?.fps || 30);
        setPlayheadSec((t) => Math.min(projectDurationSec, t + step));
      } else if (e.key === "Home") {
        setPlayheadSec(0);
      } else if (e.key === "End") {
        setPlayheadSec(projectDurationSec);
      } else if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === "c") {
        if (selectedClip) setClipboardClip(selectedClip);
      } else if (mod && e.key.toLowerCase() === "x") {
        if (selectedClip) {
          setClipboardClip(selectedClip);
          deleteClip(selectedClip.id);
        }
      } else if (mod && e.key.toLowerCase() === "v") {
        if (clipboardClip) {
          const pasted: TimelineClip = {
            ...clipboardClip,
            id: makeId("clip"),
            startTimeSec: Number(playheadSec.toFixed(2)),
          };
          mutateProject((p) => ({ ...p, clips: [...p.clips, pasted] }));
          setSelectedClipId(pasted.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    view,
    selectedClipId,
    selectedClip,
    clipboardClip,
    playheadSec,
    activeProject,
    projectDurationSec,
    splitClipAtPlayhead,
    deleteClip,
    mutateProject,
    handleUndo,
    handleRedo,
  ]);

  // Global mouse move/up for timeline drag & trim
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag || !activeProject) return;
      const dx = e.clientX - drag.startX;
      const dt = dx / pxPerSec;

      if (drag.mode === "scrub" && timelineScrollRef.current) {
        const rect = timelineScrollRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left + timelineScrollRef.current.scrollLeft - 148;
        setPlayheadSec(Math.max(0, Math.min(projectDurationSec, x / pxPerSec)));
        return;
      }

      if (!drag.clipId) return;
      const snapPoints = snapEnabled
        ? [
            0,
            playheadSec,
            ...activeProject.clips
              .filter((c) => c.id !== drag.clipId)
              .flatMap((c) => [c.startTimeSec, c.startTimeSec + c.durationSec]),
          ]
        : [];

      const snapTime = (t: number) => {
        for (const sp of snapPoints) {
          if (Math.abs(t - sp) < 0.18) return sp;
        }
        return t;
      };

      mutateProject(
        (p) => ({
          ...p,
          clips: p.clips.map((c) => {
            if (c.id !== drag.clipId) return c;
            if (drag.mode === "move") {
              const rawStart = Math.max(0, (drag.origStartSec ?? 0) + dt);
              return { ...c, startTimeSec: Number(snapTime(rawStart).toFixed(2)) };
            }
            if (drag.mode === "trim-right") {
              const nextDur = Math.max(0.3, (drag.origDurationSec ?? 1) + dt);
              return { ...c, durationSec: Number(nextDur.toFixed(2)) };
            }
            if (drag.mode === "trim-left") {
              const delta = Math.min((drag.origDurationSec ?? 1) - 0.3, Math.max(-(drag.origStartSec ?? 0), dt));
              return {
                ...c,
                startTimeSec: Number(((drag.origStartSec ?? 0) + delta).toFixed(2)),
                durationSec: Number(((drag.origDurationSec ?? 1) - delta).toFixed(2)),
                trimStartSec: Math.max(0, Number(((drag.origTrimStartSec ?? 0) + delta).toFixed(2))),
              };
            }
            return c;
          }),
        }),
        false
      );
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [activeProject, pxPerSec, snapEnabled, playheadSec, projectDurationSec, mutateProject]);

  // Export handler
  const handleRunExport = async () => {
    if (!activeProject) return;
    setExporting(true);
    setExportPct(0);
    setExportStage("Preparing...");
    setExportedUrl(null);
    const ac = new AbortController();
    exportAbortRef.current = ac;
    try {
      const res = await exportProjectToVideo(activeProject, {
        resolution: exportRes,
        fps: exportFps,
        videoBitrateMbps: exportBitrateMbps,
        format: "webm-vp9",
        signal: ac.signal,
        onProgress: ({ pct, stage, etaSec }) => {
          setExportPct(pct);
          setExportStage(stage);
          setExportEta(etaSec);
        },
      });
      const url = URL.createObjectURL(res.blob);
      setExportedUrl(url);
      setExportedName(res.filename);
      setExportStage("Export Ready!");
    } catch (err) {
      setExportStage(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  // Snapshot PNG capture
  const handleSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProject?.title || "frame"}-${playheadSec.toFixed(2)}s.png`;
    a.click();
  };

  const canvasDims = useMemo(() => {
    const ratio: AspectRatioId = activeProject?.aspectRatio || "16:9";
    const res: ResolutionId = activeProject?.resolution || "720p";
    return RESOLUTION_MAP[ratio][res];
  }, [activeProject]);

  // Render Home View
  if (view === "home" || !activeProject) {
    return (
      <>
        <VideosHome
          projects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            updatedAt: p.updatedAt,
            scenes: p.clips.slice(0, 3).map((c) => ({
              id: c.id,
              title: c.name,
              subtitle: c.textStyle?.text || "",
              script: c.textStyle?.text || "",
              durationSec: Math.round(c.durationSec),
              bg: c.colorHex || "#064e3b",
              accent: "#fcd116",
              textColor: "#ffffff",
              avatarMode: "none",
            })),
          }))}
          onCreateBlank={() => {
            const p = createBlankStudioProject("Untitled Video");
            persistProjects([p, ...projects]);
            setActiveId(p.id);
            setView("editor");
          }}
          onStartRecord={() => {
            const p = createBlankStudioProject("Recorded Video");
            persistProjects([p, ...projects]);
            setActiveId(p.id);
            setView("editor");
            setRecorderOpen(true);
          }}
          onUploadFile={(file) => handleImportFiles([file])}
          onOpenTemplates={() => setHomeModal("templates")}
          onStartAiVideo={() => setHomeModal("ai-video")}
          onStartPersonalAvatar={() => {
            const p = createBlankStudioProject("Personal Avatar Recording");
            persistProjects([p, ...projects]);
            setActiveId(p.id);
            setView("editor");
            setRecorderOpen(true);
          }}
          onStartAiAvatar={() => {
            const p = createBlankStudioProject(
              "AI Avatar Explainer",
              legacySceneToClips([
                {
                  id: "1",
                  title: "Presenter Intro",
                  subtitle: "Welcome to Hello Ghana Studio",
                  script: "Welcome to Hello Ghana Studio",
                  durationSec: 4,
                  bg: "#064e3b",
                  accent: "#fcd116",
                  textColor: "#ffffff",
                  avatarMode: "ai-avatar",
                },
              ])
            );
            persistProjects([p, ...projects]);
            setActiveId(p.id);
            setView("editor");
          }}
          onStartDocsToVideo={() => setHomeModal("docs-to-video")}
          onStartSlidesToVideo={() => setHomeModal("docs-to-video")}
          onOpenProject={(id) => {
            setActiveId(id);
            setPlayheadSec(0);
            setSelectedClipId(null);
            setView("editor");
          }}
          onDeleteProject={(id) => persistProjects(projects.filter((p) => p.id !== id))}
        />

        {/* Home Modals */}
        {homeModal === "templates" && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-2xl w-full p-5 border border-zinc-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Choose a Video Template</h3>
                <button onClick={() => setHomeModal(null)} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VIDEO_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => {
                      const p = createBlankStudioProject(tpl.name, legacySceneToClips(tpl.build()));
                      persistProjects([p, ...projects]);
                      setActiveId(p.id);
                      setHomeModal(null);
                      setView("editor");
                    }}
                    className="text-left p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500 transition-colors"
                  >
                    <p className="font-semibold text-sm">{tpl.name}</p>
                    <p className="text-xs text-zinc-500 mt-1">{tpl.category}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {(homeModal === "ai-video" || homeModal === "docs-to-video") && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-lg w-full p-5 border border-zinc-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  {homeModal === "ai-video" ? (
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <FileText className="w-4 h-4 text-emerald-500" />
                  )}
                  {homeModal === "ai-video" ? "Script to Multi-Scene Timeline" : "Document to Video Scenes"}
                </h3>
                <button onClick={() => setHomeModal(null)} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={5}
                value={homeModal === "ai-video" ? aiPrompt : docsText}
                onChange={(e) => (homeModal === "ai-video" ? setAiPrompt(e.target.value) : setDocsText(e.target.value))}
                placeholder="Enter each scene or bullet point on a new line..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent p-3 text-sm"
              />
              <button
                onClick={() => {
                  const raw = (homeModal === "ai-video" ? aiPrompt : docsText).trim();
                  const lines = raw
                    .split(/\n+/)
                    .map((l) => l.trim())
                    .filter(Boolean);
                  const scenes: VideoScene[] = (lines.length ? lines : ["Opening Scene", "Key Message", "Closing Call to Action"]).map(
                    (line, idx) => ({
                      id: String(idx + 1),
                      title: line.slice(0, 60),
                      subtitle: line.length > 60 ? line.slice(60, 140) : "",
                      script: line,
                      durationSec: 4,
                      bg: idx % 2 === 0 ? "#064e3b" : "#111827",
                      accent: "#fcd116",
                      textColor: "#ffffff",
                      animation: "fade",
                      avatarMode: "none",
                    })
                  );
                  const p = createBlankStudioProject(homeModal === "ai-video" ? "Scripted Video" : "Doc Video", legacySceneToClips(scenes));
                  persistProjects([p, ...projects]);
                  setActiveId(p.id);
                  setHomeModal(null);
                  setView("editor");
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                Build Timeline Scenes
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      ref={studioRootRef}
      className="flex flex-col h-[calc(100vh-4rem)] min-h-[640px] bg-zinc-950 text-zinc-100 overflow-hidden select-none rounded-xl border border-zinc-800"
    >
      {/* Top Application Bar */}
      <header className="h-12 shrink-0 bg-zinc-900/90 border-b border-zinc-800 pl-14 pr-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => {
              setIsPlaying(false);
              setView("home");
            }}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
            title="Back to Video Projects"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <input
            value={activeProject.title}
            onChange={(e) => mutateProject((p) => ({ ...p, title: e.target.value }), false)}
            className="bg-transparent border border-transparent hover:border-zinc-700 focus:border-emerald-500 rounded px-2 py-0.5 text-sm font-semibold text-white w-44 truncate focus:outline-none"
          />
          <span className="text-[11px] text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> {saveStatus}
          </span>
        </div>

        {/* Edit & Format Controls */}
        <div className="flex items-center gap-1.5">
          <button onClick={handleUndo} disabled={undoStack.length === 0} className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30" title="Undo (Ctrl+Z)">
            <Undo2 className="w-4 h-4" />
          </button>
          <button onClick={handleRedo} disabled={redoStack.length === 0} className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30" title="Redo (Ctrl+Shift+Z)">
            <Redo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-zinc-800 mx-1" />
          <button
            onClick={() => selectedClipId && splitClipAtPlayhead(selectedClipId)}
            disabled={!selectedClipId}
            className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30"
            title="Split Clip at Playhead (S)"
          >
            <Scissors className="w-4 h-4" />
          </button>
          <button
            onClick={() => selectedClip && setClipboardClip(selectedClip)}
            disabled={!selectedClip}
            className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30"
            title="Copy Clip (Ctrl+C)"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (!clipboardClip) return;
              const pasted = { ...clipboardClip, id: makeId("clip"), startTimeSec: Number(playheadSec.toFixed(2)) };
              mutateProject((p) => ({ ...p, clips: [...p.clips, pasted] }));
              setSelectedClipId(pasted.id);
            }}
            disabled={!clipboardClip}
            className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30"
            title="Paste Clip (Ctrl+V)"
          >
            <ClipboardPaste className="w-4 h-4" />
          </button>
          <button
            onClick={() => selectedClipId && deleteClip(selectedClipId)}
            disabled={!selectedClipId}
            className="p-1.5 rounded hover:bg-zinc-800 text-rose-400 disabled:opacity-30"
            title="Delete Clip (Del)"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-zinc-800 mx-1" />

          <select
            value={activeProject.aspectRatio}
            onChange={(e) => mutateProject((p) => ({ ...p, aspectRatio: e.target.value as AspectRatioId }))}
            className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs"
            title="Aspect Ratio"
          >
            <option value="16:9">16:9</option>
            <option value="9:16">9:16</option>
            <option value="1:1">1:1</option>
            <option value="4:5">4:5</option>
            <option value="21:9">21:9</option>
          </select>
          <select
            value={activeProject.resolution}
            onChange={(e) => mutateProject((p) => ({ ...p, resolution: e.target.value as ResolutionId }))}
            className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs"
            title="Preview Resolution"
          >
            <option value="480p">480p</option>
            <option value="720p">720p</option>
            <option value="1080p">1080p</option>
            <option value="2160p">4K</option>
          </select>
          <select
            value={activeProject.fps}
            onChange={(e) => mutateProject((p) => ({ ...p, fps: Number(e.target.value) }))}
            className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs"
            title="Frame Rate"
          >
            <option value={24}>24 fps</option>
            <option value={30}>30 fps</option>
            <option value={60}>60 fps</option>
          </select>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setRecorderOpen(true)}
            className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-xs font-medium flex items-center gap-1.5"
          >
            <Video className="w-3.5 h-3.5" /> Record
          </button>
          <button
            onClick={() => topFileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Import
          </button>
          <input
            ref={topFileInputRef}
            type="file"
            multiple
            accept="video/*,audio/*,image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) handleImportFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            onClick={() => {
              setIsPlaying(false);
              setExportRes(activeProject.resolution);
              setExportFps(activeProject.fps);
              setExportOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          <button
            onClick={() => setShortcutsOpen(true)}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
            title="Keyboard Shortcuts"
          >
            <Keyboard className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (!document.fullscreenElement) {
                studioRootRef.current?.requestFullscreen?.().catch(() => {});
                setIsFullscreen(true);
              } else {
                document.exitFullscreen?.().catch(() => {});
                setIsFullscreen(false);
              }
            }}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
            title="Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Middle Area */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <LeftResourcePanel
          project={activeProject}
          selectedClip={selectedClip}
          activeTab={leftTab}
          onTabChange={setLeftTab}
          onImportFiles={handleImportFiles}
          onAddMediaToTimeline={(asset, kind) => addMediaToTimeline(asset, kind)}
          onAddTextClip={(preset) => {
            const c: TimelineClip = {
              id: makeId("txt"),
              trackId: preset.id === "subtitle" ? "tr-sub" : "tr-text",
              type: preset.id === "subtitle" ? "subtitle" : "text",
              name: preset.label,
              startTimeSec: Number(playheadSec.toFixed(2)),
              durationSec: 4,
              trimStartSec: 0,
              sourceDurationSec: 4,
              speed: 1,
              volume: 1,
              muted: false,
              fadeInSec: 0,
              fadeOutSec: 0,
              textStyle: {
                text: preset.text,
                fontFamily: "Inter, sans-serif",
                fontSize: preset.fontSize,
                fontWeight: preset.fontWeight,
                italic: false,
                color: preset.color,
                bgColor: preset.bgColor,
                bgOpacity: preset.bgOpacity,
                align: "center",
                letterSpacing: 0,
                borderRadius: 12,
                shadow: true,
                animation: preset.animation,
              },
              transform: { ...DEFAULT_TRANSFORM, y: preset.y ?? 0 },
              color: { ...DEFAULT_COLOR },
              effects: [],
              keyframes: {},
            };
            mutateProject((p) => ({ ...p, clips: [...p.clips, c] }));
            setSelectedClipId(c.id);
          }}
          onAddStickerClip={(emoji) => {
            const c: TimelineClip = {
              id: makeId("stk"),
              trackId: "tr-text",
              type: "text",
              name: `Sticker ${emoji}`,
              startTimeSec: Number(playheadSec.toFixed(2)),
              durationSec: 3,
              trimStartSec: 0,
              sourceDurationSec: 3,
              speed: 1,
              volume: 1,
              muted: false,
              fadeInSec: 0,
              fadeOutSec: 0,
              textStyle: {
                text: emoji,
                fontFamily: "Inter, sans-serif",
                fontSize: 96,
                fontWeight: 700,
                italic: false,
                color: "#ffffff",
                bgColor: "#000000",
                bgOpacity: 0,
                align: "center",
                letterSpacing: 0,
                borderRadius: 0,
                shadow: false,
                animation: "bounce",
              },
              transform: { ...DEFAULT_TRANSFORM },
              color: { ...DEFAULT_COLOR },
              effects: [],
              keyframes: {},
            };
            mutateProject((p) => ({ ...p, clips: [...p.clips, c] }));
            setSelectedClipId(c.id);
          }}
          onApplyTransitionToSelected={(type: TransitionType) => {
            if (!selectedClipId) return;
            mutateProject((p) => ({
              ...p,
              clips: p.clips.map((c) =>
                c.id === selectedClipId ? { ...c, transitionIn: { type, durationSec: 0.8 } } : c
              ),
            }));
          }}
          onAddEffectToSelected={(type: EffectType, label: string, intensity: number) => {
            if (!selectedClipId) return;
            mutateProject((p) => ({
              ...p,
              clips: p.clips.map((c) =>
                c.id === selectedClipId
                  ? { ...c, effects: [...c.effects, { id: makeId("fx"), type, label, intensity, enabled: true }] }
                  : c
              ),
            }));
          }}
          onImportStockAsset={(asset, add) => {
            mutateProject((p) => ({ ...p, media: [...p.media, asset] }));
            if (add) addMediaToTimeline(asset, "audio", playheadSec);
          }}
          onImportCaptions={(clips) => {
            mutateProject((p) => ({ ...p, clips: [...p.clips, ...clips] }));
          }}
          onApplyStudioTemplate={(tpl) => {
            let cursor = playheadSec;
            const newClips: TimelineClip[] = tpl.clips.map((item) => {
              const clip: TimelineClip = {
                id: makeId("tpl"),
                trackId: item.kind === "shape" ? "tr-v1" : "tr-text",
                type: item.kind,
                name: item.label,
                startTimeSec: Number((item.kind === "shape" ? playheadSec : cursor).toFixed(2)),
                durationSec: item.duration,
                trimStartSec: 0,
                sourceDurationSec: item.duration,
                speed: 1,
                volume: 1,
                muted: false,
                fadeInSec: 0,
                fadeOutSec: 0,
                colorHex: item.colorHex,
                textStyle:
                  item.kind === "text"
                    ? {
                        text: item.text || item.label,
                        fontFamily: "Inter, sans-serif",
                        fontSize: 48,
                        fontWeight: 700,
                        italic: false,
                        color: "#ffffff",
                        bgColor: "#000000",
                        bgOpacity: 0,
                        align: "center",
                        letterSpacing: 0,
                        borderRadius: 12,
                        shadow: true,
                        animation: "fade-in",
                      }
                    : undefined,
                transform: { ...DEFAULT_TRANSFORM, y: item.y ?? 0 },
                color: { ...DEFAULT_COLOR },
                effects: [],
                keyframes: {},
              };
              if (item.kind === "text") cursor += item.duration;
              return clip;
            });
            mutateProject((p) => ({ ...p, aspectRatio: tpl.aspect, clips: [...p.clips, ...newClips] }));
          }}
          onOpenRecorder={() => setRecorderOpen(true)}
        />

        {/* Central Preview Monitor */}
        <main className="flex-1 min-w-0 bg-zinc-900/60 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 flex items-center justify-center p-4 relative overflow-hidden">
            <div className="relative max-w-full max-h-full flex items-center justify-center shadow-2xl rounded-lg overflow-hidden border border-zinc-800 bg-black">
              <canvas
                ref={canvasRef}
                width={canvasDims.w}
                height={canvasDims.h}
                className="max-w-full max-h-[calc(100vh-24rem)] w-auto h-auto object-contain block"
              />
            </div>
          </div>

          {/* Transport Controls */}
          <div className="h-11 shrink-0 bg-zinc-950 border-t border-zinc-800/80 px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-emerald-400 font-semibold">{formatTimecode(playheadSec, activeProject.fps)}</span>
              <span className="text-zinc-600">/</span>
              <span className="text-zinc-400">{formatTimecode(projectDurationSec, activeProject.fps)}</span>
            </div>

            <div className="flex items-center gap-1">
              <button onClick={() => setPlayheadSec(0)} className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300" title="Start (Home)">
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPlayheadSec((t) => Math.max(0, t - 1 / activeProject.fps))}
                className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300"
                title="Previous Frame (←)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center"
                title="Play / Pause (Space)"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                onClick={() => setPlayheadSec((t) => Math.min(projectDurationSec, t + 1 / activeProject.fps))}
                className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300"
                title="Next Frame (→)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button onClick={() => setPlayheadSec(projectDurationSec)} className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300" title="End (End)">
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 text-[11px]"
                title="Playback Speed"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2x</option>
              </select>
              <button
                onClick={() => setLoopPlayback((l) => !l)}
                className={`p-1.5 rounded ${loopPlayback ? "bg-emerald-600/20 text-emerald-400" : "text-zinc-400 hover:bg-zinc-800"}`}
                title="Loop Playback"
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowSafeGuides((s) => !s)}
                className={`p-1.5 rounded ${showSafeGuides ? "bg-emerald-600/20 text-emerald-400" : "text-zinc-400 hover:bg-zinc-800"}`}
                title="Safe Area Guides"
              >
                <Scan className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowGridGuides((g) => !g)}
                className={`p-1.5 rounded ${showGridGuides ? "bg-emerald-600/20 text-emerald-400" : "text-zinc-400 hover:bg-zinc-800"}`}
                title="Rule of Thirds Grid"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button onClick={handleSnapshot} className="p-1.5 rounded text-zinc-400 hover:bg-zinc-800" title="Capture Frame PNG">
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </main>

        <RightInspectorPanel
          clip={selectedClip}
          playheadSec={playheadSec}
          onUpdateClip={(clipId, updater) =>
            mutateProject((p) => ({
              ...p,
              clips: p.clips.map((c) => (c.id === clipId ? updater(c) : c)),
            }))
          }
          onDeleteClip={deleteClip}
          onDuplicateClip={duplicateClip}
          onSplitClip={splitClipAtPlayhead}
        />
      </div>

      {/* Bottom Multitrack Timeline */}
      <section className="h-[245px] shrink-0 bg-zinc-950 border-t border-zinc-800 flex flex-col">
        {/* Timeline Toolbar */}
        <div className="h-9 shrink-0 border-b border-zinc-800/80 px-3 flex items-center justify-between bg-zinc-900/50 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSnapEnabled((s) => !s)}
              className={`px-2 py-1 rounded flex items-center gap-1 text-[11px] ${
                snapEnabled ? "bg-emerald-600/20 text-emerald-400" : "text-zinc-400 hover:bg-zinc-800"
              }`}
              title="Magnetic Snapping"
            >
              <Magnet className="w-3 h-3" /> Snap
            </button>
            <button
              onClick={() => selectedClipId && splitClipAtPlayhead(selectedClipId)}
              disabled={!selectedClipId}
              className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 flex items-center gap-1 text-[11px]"
            >
              <Scissors className="w-3 h-3" /> Split (S)
            </button>
            <button
              onClick={() =>
                mutateProject((p) => ({
                  ...p,
                  markers: [
                    ...p.markers,
                    { id: makeId("m"), timeSec: Number(playheadSec.toFixed(2)), label: `M${p.markers.length + 1}`, color: "#f59e0b" },
                  ],
                }))
              }
              className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 flex items-center gap-1 text-[11px]"
            >
              <Flag className="w-3 h-3 text-amber-400" /> Marker (M)
            </button>
            <button
              onClick={() =>
                mutateProject((p) => ({
                  ...p,
                  tracks: [
                    ...p.tracks,
                    {
                      id: makeId("trk"),
                      name: `Overlay ${p.tracks.length + 1}`,
                      kind: "overlay",
                      muted: false,
                      solo: false,
                      hidden: false,
                      locked: false,
                      volume: 1,
                    },
                  ],
                }))
              }
              className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 flex items-center gap-1 text-[11px]"
            >
              <Plus className="w-3 h-3" /> Track
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-500">Zoom</span>
            <input
              type="range"
              min={20}
              max={140}
              value={pxPerSec}
              onChange={(e) => setPxPerSec(Number(e.target.value))}
              className="w-24 accent-emerald-500"
            />
          </div>
        </div>

        {/* Scrollable Tracks + Time Ruler */}
        <div ref={timelineScrollRef} className="flex-1 overflow-auto relative">
          <div style={{ width: Math.max(900, 148 + projectDurationSec * pxPerSec) }} className="relative min-h-full">
            {/* Time Ruler */}
            <div
              onMouseDown={(e) => {
                if (!timelineScrollRef.current) return;
                const rect = timelineScrollRef.current.getBoundingClientRect();
                const x = e.clientX - rect.left + timelineScrollRef.current.scrollLeft - 148;
                setPlayheadSec(Math.max(0, Math.min(projectDurationSec, x / pxPerSec)));
                dragRef.current = { mode: "scrub", startX: e.clientX };
              }}
              className="h-6 sticky top-0 z-20 bg-zinc-900 border-b border-zinc-800 flex cursor-pointer"
            >
              <div className="w-[148px] shrink-0 sticky left-0 bg-zinc-900 border-r border-zinc-800 px-2 flex items-center text-[10px] text-zinc-500">
                Tracks
              </div>
              <div className="flex-1 relative">
                {Array.from({ length: Math.ceil(projectDurationSec) + 1 }).map((_, sec) => (
                  <div
                    key={sec}
                    style={{ left: sec * pxPerSec }}
                    className="absolute top-0 bottom-0 border-l border-zinc-800 text-[9px] text-zinc-500 pl-1 pt-0.5"
                  >
                    {sec % 2 === 0 ? `${sec}s` : ""}
                  </div>
                ))}
                {activeProject.markers.map((m) => (
                  <div
                    key={m.id}
                    style={{ left: m.timeSec * pxPerSec }}
                    title={`${m.label} @ ${m.timeSec}s`}
                    className="absolute top-0 w-2.5 h-2.5 bg-amber-400 rotate-45 -translate-x-1/2 mt-1"
                  />
                ))}
              </div>
            </div>

            {/* Playhead Line */}
            <div
              style={{ left: 148 + playheadSec * pxPerSec }}
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-30 pointer-events-none"
            >
              <div className="w-3 h-3 bg-rose-500 -translate-x-[5px] rotate-45 -mt-1" />
            </div>

            {/* Track Rows */}
            {activeProject.tracks.map((track: TimelineTrack) => {
              const trackClips = activeProject.clips.filter((c) => c.trackId === track.id);
              return (
                <div key={track.id} className="h-11 border-b border-zinc-800/70 flex">
                  {/* Track Header */}
                  <div className="w-[148px] shrink-0 sticky left-0 z-10 bg-zinc-950 border-r border-zinc-800 px-2 flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium truncate text-zinc-300">{track.name}</span>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() =>
                          mutateProject((p) => ({
                            ...p,
                            tracks: p.tracks.map((t) => (t.id === track.id ? { ...t, muted: !t.muted } : t)),
                          }))
                        }
                        className={`p-1 rounded ${track.muted ? "text-rose-400 bg-rose-950/50" : "text-zinc-500 hover:text-zinc-200"}`}
                        title="Mute Track"
                      >
                        {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      </button>
                      <button
                        onClick={() =>
                          mutateProject((p) => ({
                            ...p,
                            tracks: p.tracks.map((t) => (t.id === track.id ? { ...t, hidden: !t.hidden } : t)),
                          }))
                        }
                        className={`p-1 rounded ${track.hidden ? "text-amber-400" : "text-zinc-500 hover:text-zinc-200"}`}
                        title="Hide Track"
                      >
                        {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                      <button
                        onClick={() =>
                          mutateProject((p) => ({
                            ...p,
                            tracks: p.tracks.map((t) => (t.id === track.id ? { ...t, locked: !t.locked } : t)),
                          }))
                        }
                        className={`p-1 rounded ${track.locked ? "text-amber-400" : "text-zinc-500 hover:text-zinc-200"}`}
                        title="Lock Track"
                      >
                        {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  {/* Track Lane */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const mediaId = e.dataTransfer.getData("application/hg-media-id");
                      const asset = activeProject.media.find((m) => m.id === mediaId);
                      if (asset) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const dropSec = Math.max(0, (e.clientX - rect.left) / pxPerSec);
                        addMediaToTimeline(
                          asset,
                          track.kind === "audio" ? "audio" : track.kind === "overlay" ? "overlay" : "video",
                          dropSec
                        );
                      }
                    }}
                    className="flex-1 relative bg-zinc-950/60"
                  >
                    {trackClips.map((clip) => {
                      const selected = clip.id === selectedClipId;
                      const colorClass =
                        clip.type === "audio"
                          ? "bg-sky-700/80 border-sky-400/50"
                          : clip.type === "text" || clip.type === "subtitle"
                            ? "bg-amber-700/80 border-amber-400/50"
                            : "bg-emerald-700/80 border-emerald-400/50";
                      return (
                        <div
                          key={clip.id}
                          style={{
                            left: clip.startTimeSec * pxPerSec,
                            width: Math.max(24, clip.durationSec * pxPerSec),
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setSelectedClipId(clip.id);
                            if (track.locked) return;
                            dragRef.current = {
                              mode: "move",
                              clipId: clip.id,
                              startX: e.clientX,
                              origStartSec: clip.startTimeSec,
                            };
                          }}
                          className={`absolute top-1 bottom-1 rounded-md border px-2 flex items-center justify-between cursor-grab active:cursor-grabbing overflow-hidden ${colorClass} ${
                            selected ? "ring-2 ring-white z-10" : "opacity-90 hover:opacity-100"
                          }`}
                        >
                          <div
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              if (track.locked) return;
                              dragRef.current = {
                                mode: "trim-left",
                                clipId: clip.id,
                                startX: e.clientX,
                                origStartSec: clip.startTimeSec,
                                origDurationSec: clip.durationSec,
                                origTrimStartSec: clip.trimStartSec,
                              };
                            }}
                            className="w-1.5 h-full cursor-ew-resize absolute left-0 top-0 hover:bg-white/40"
                          />
                          <span className="text-[11px] font-medium truncate text-white pointer-events-none">
                            {clip.name}
                          </span>
                          {clip.transitionIn && (
                            <span className="text-[9px] bg-black/40 px-1 rounded text-emerald-200 ml-1 shrink-0">
                              FX
                            </span>
                          )}
                          <div
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              if (track.locked) return;
                              dragRef.current = {
                                mode: "trim-right",
                                clipId: clip.id,
                                startX: e.clientX,
                                origDurationSec: clip.durationSec,
                              };
                            }}
                            className="w-1.5 h-full cursor-ew-resize absolute right-0 top-0 hover:bg-white/40"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recorder Modal */}
      <RecorderModal
        open={recorderOpen}
        onClose={() => setRecorderOpen(false)}
        onSaveRecording={async (file) => {
          await handleImportFiles([file]);
        }}
      />

      {/* Export Modal */}
      {exportOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-4 text-zinc-100">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Export Video</h3>
              <button onClick={() => !exporting && setExportOpen(false)} className="p-1 rounded hover:bg-zinc-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-zinc-400">Resolution</span>
                <select
                  value={exportRes}
                  onChange={(e) => setExportRes(e.target.value as ResolutionId)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-2"
                >
                  <option value="360p">360p</option>
                  <option value="480p">480p</option>
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="1440p">1440p QHD</option>
                  <option value="2160p">2160p 4K</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Frame Rate</span>
                <select
                  value={exportFps}
                  onChange={(e) => setExportFps(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-2"
                >
                  <option value={24}>24 FPS</option>
                  <option value={25}>25 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-zinc-400">Video Bitrate ({exportBitrateMbps} Mbps • WebM VP9/VP8 + Opus)</span>
              <input
                type="range"
                min={2}
                max={20}
                value={exportBitrateMbps}
                onChange={(e) => setExportBitrateMbps(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </label>

            {(exporting || exportStage) && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    {exporting && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />}
                    {exportStage}
                  </span>
                  <span className="font-mono text-emerald-400">
                    {exportPct}% {exporting && exportEta > 0 ? `• ~${exportEta}s left` : ""}
                  </span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${exportPct}%` }} />
                </div>
              </div>
            )}

            {exportedUrl && (
              <div className="space-y-2">
                <video src={exportedUrl} controls className="w-full rounded-lg bg-black max-h-44" />
                <a
                  href={exportedUrl}
                  download={exportedName}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Download {exportedName}
                </a>
              </div>
            )}

            <div className="flex gap-2">
              {exporting ? (
                <button
                  onClick={() => exportAbortRef.current?.abort()}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                >
                  Cancel Export
                </button>
              ) : (
                <button
                  onClick={handleRunExport}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Render & Export Video
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Keyboard Shortcuts</h3>
              <button onClick={() => setShortcutsOpen(false)} className="p-1 rounded hover:bg-zinc-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-zinc-300">
              {[
                ["Space / K", "Play / Pause"],
                ["L / J", "Fast Forward / Rewind"],
                ["← / →", "Prev / Next Frame"],
                ["S", "Split Clip at Playhead"],
                ["I / O", "Set In / Out Point"],
                ["M", "Add Timeline Marker"],
                ["Del / Backspace", "Delete Selected Clip"],
                ["Ctrl/Cmd + Z", "Undo"],
                ["Ctrl/Cmd + Shift + Z", "Redo"],
                ["Ctrl/Cmd + C / V / X", "Copy / Paste / Cut"],
                ["Home / End", "Jump Start / End"],
                ["F", "Fullscreen Studio"],
              ].map(([k, desc]) => (
                <div key={k} className="bg-zinc-950 border border-zinc-800 rounded p-2 flex justify-between gap-2">
                  <kbd className="text-emerald-400 font-mono">{k}</kbd>
                  <span className="text-zinc-400 text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
