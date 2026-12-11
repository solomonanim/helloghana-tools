export type AspectRatioId = "16:9" | "9:16" | "1:1" | "4:5" | "21:9";
export type ResolutionId = "360p" | "480p" | "720p" | "1080p" | "1440p" | "2160p";

export interface MediaAsset {
  id: string;
  name: string;
  type: "video" | "audio" | "image";
  url: string;
  mimeType: string;
  durationSec: number;
  width?: number;
  height?: number;
  waveform?: number[];
  thumbnailUrl?: string;
  folder?: string;
  missing?: boolean;
  createdAt: number;
}

export interface Keyframe {
  id: string;
  timeOffsetSec: number;
  value: number;
  easing: "linear" | "ease-in" | "ease-out" | "ease-in-out";
}

export interface ClipTransform {
  x: number; // % offset from center (-100 to 100)
  y: number; // % offset from center (-100 to 100)
  scale: number; // 1 = 100%
  rotation: number; // degrees
  opacity: number; // 0 to 1
  flipH: boolean;
  flipV: boolean;
  cropTop: number; // % 0-45
  cropBottom: number; // % 0-45
  cropLeft: number; // % 0-45
  cropRight: number; // % 0-45
}

export interface ColorAdjustments {
  brightness: number; // -100 to 100 (0 = normal)
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  temperature: number; // -100 to 100
  hue: number; // -180 to 180
  vignette: number; // 0 to 100
  fade: number; // 0 to 100
}

export type EffectType =
  | "blur"
  | "glow"
  | "vignette"
  | "grain"
  | "chromatic"
  | "pixelate"
  | "cinematic"
  | "vintage"
  | "bw"
  | "warm"
  | "cool"
  | "dramatic";

export interface VideoEffect {
  id: string;
  type: EffectType;
  label: string;
  intensity: number; // 0 to 100
  enabled: boolean;
}

export type TransitionType =
  | "none"
  | "cross-dissolve"
  | "fade-black"
  | "fade-white"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "zoom"
  | "wipe"
  | "circle-reveal";

export interface TransitionSpec {
  type: TransitionType;
  durationSec: number;
}

export type TextAnimationType =
  | "none"
  | "fade-in"
  | "slide-up"
  | "zoom-in"
  | "typewriter"
  | "bounce";

export interface TextStyle {
  text: string;
  subtitle?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  color: string;
  bgColor: string;
  bgOpacity: number;
  align: "left" | "center" | "right";
  letterSpacing: number;
  borderRadius: number;
  shadow: boolean;
  animation: TextAnimationType;
}

export interface ChromaKeySpec {
  enabled: boolean;
  keyColor: string;
  tolerance: number; // 0 to 100
}

export interface MaskSpec {
  type: "none" | "rect" | "circle";
  invert: boolean;
}

export interface TimelineClip {
  id: string;
  trackId: string;
  type: "video" | "image" | "audio" | "text" | "subtitle" | "shape";
  name: string;
  mediaId?: string;
  startTimeSec: number;
  durationSec: number;
  trimStartSec: number;
  sourceDurationSec: number;
  speed: number;
  reversed?: boolean;
  volume: number; // 0 to 2
  muted?: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  colorHex?: string;
  transform: ClipTransform;
  color: ColorAdjustments;
  effects: VideoEffect[];
  transitionIn?: TransitionSpec;
  textStyle?: TextStyle;
  chromaKey?: ChromaKeySpec;
  mask?: MaskSpec;
  keyframes?: Record<string, Keyframe[]>;
}

export interface TimelineTrack {
  id: string;
  name: string;
  kind: "video" | "overlay" | "text" | "audio" | "subtitle";
  muted: boolean;
  solo: boolean;
  locked: boolean;
  hidden: boolean;
  volume: number;
}

export interface TimelineMarker {
  id: string;
  timeSec: number;
  label: string;
  color: string;
}

export interface StudioProject {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  aspectRatio: AspectRatioId;
  resolution: ResolutionId;
  fps: number;
  tracks: TimelineTrack[];
  clips: TimelineClip[];
  media: MediaAsset[];
  markers: TimelineMarker[];
}

export const DEFAULT_TRANSFORM: ClipTransform = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 1,
  flipH: false,
  flipV: false,
  cropTop: 0,
  cropBottom: 0,
  cropLeft: 0,
  cropRight: 0,
};

export const DEFAULT_COLOR: ColorAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  hue: 0,
  vignette: 0,
  fade: 0,
};

export const RESOLUTION_MAP: Record<AspectRatioId, Record<ResolutionId, { w: number; h: number }>> = {
  "16:9": {
    "360p": { w: 640, h: 360 },
    "480p": { w: 854, h: 480 },
    "720p": { w: 1280, h: 720 },
    "1080p": { w: 1920, h: 1080 },
    "1440p": { w: 2560, h: 1440 },
    "2160p": { w: 3840, h: 2160 },
  },
  "9:16": {
    "360p": { w: 360, h: 640 },
    "480p": { w: 480, h: 854 },
    "720p": { w: 720, h: 1280 },
    "1080p": { w: 1080, h: 1920 },
    "1440p": { w: 1440, h: 2560 },
    "2160p": { w: 2160, h: 3840 },
  },
  "1:1": {
    "360p": { w: 360, h: 360 },
    "480p": { w: 480, h: 480 },
    "720p": { w: 720, h: 720 },
    "1080p": { w: 1080, h: 1080 },
    "1440p": { w: 1440, h: 1440 },
    "2160p": { w: 2160, h: 2160 },
  },
  "4:5": {
    "360p": { w: 360, h: 450 },
    "480p": { w: 480, h: 600 },
    "720p": { w: 720, h: 900 },
    "1080p": { w: 1080, h: 1350 },
    "1440p": { w: 1440, h: 1800 },
    "2160p": { w: 2160, h: 2700 },
  },
  "21:9": {
    "360p": { w: 840, h: 360 },
    "480p": { w: 1120, h: 480 },
    "720p": { w: 1680, h: 720 },
    "1080p": { w: 2520, h: 1080 },
    "1440p": { w: 3360, h: 1440 },
    "2160p": { w: 5040, h: 2160 },
  },
};

export function createDefaultTracks(): TimelineTrack[] {
  return [
    { id: "tr-text", name: "Titles & Overlays", kind: "text", muted: false, solo: false, locked: false, hidden: false, volume: 1 },
    { id: "tr-v2", name: "Overlay / PiP", kind: "overlay", muted: false, solo: false, locked: false, hidden: false, volume: 1 },
    { id: "tr-v1", name: "Video 1", kind: "video", muted: false, solo: false, locked: false, hidden: false, volume: 1 },
    { id: "tr-sub", name: "Subtitles", kind: "subtitle", muted: false, solo: false, locked: false, hidden: false, volume: 1 },
    { id: "tr-a1", name: "Audio / Music", kind: "audio", muted: false, solo: false, locked: false, hidden: false, volume: 1 },
  ];
}
