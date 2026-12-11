import type { MediaAsset, TimelineClip } from "./types";
import { DEFAULT_COLOR, DEFAULT_TRANSFORM } from "./types";

/**
 * Extracts real metadata, thumbnail, and audio waveform peaks from an uploaded File.
 */
export async function inspectMediaFile(file: File): Promise<MediaAsset> {
  const url = URL.createObjectURL(file);
  const id = `med-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file.name);
  const isAudio = file.type.startsWith("audio/") || /\.(mp3|wav|aac|m4a|ogg|flac)$/i.test(file.name);

  if (isVideo) {
    const meta = await new Promise<{ duration: number; w: number; h: number; thumb?: string }>((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;
      video.src = url;
      const cleanup = () => {
        video.onloadeddata = null;
        video.onseeked = null;
        video.onerror = null;
      };
      video.onloadeddata = () => {
        video.currentTime = Math.min(0.5, (video.duration || 1) * 0.15);
      };
      video.onseeked = () => {
        let thumb: string | undefined;
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 160;
          canvas.height = 90;
          const ctx = canvas.getContext("2d");
          if (ctx && video.videoWidth && video.videoHeight) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumb = canvas.toDataURL("image/jpeg", 0.7);
          }
        } catch {
          // ignore
        }
        cleanup();
        resolve({
          duration: Number.isFinite(video.duration) && video.duration > 0 ? Number(video.duration.toFixed(2)) : 6,
          w: video.videoWidth || 1280,
          h: video.videoHeight || 720,
          thumb,
        });
      };
      video.onerror = () => {
        cleanup();
        resolve({ duration: 6, w: 1280, h: 720 });
      };
    });

    return {
      id,
      name: file.name,
      type: "video",
      url,
      mimeType: file.type || "video/mp4",
      durationSec: meta.duration,
      width: meta.w,
      height: meta.h,
      thumbnailUrl: meta.thumb,
      createdAt: Date.now(),
    };
  }

  if (isAudio) {
    let durationSec = 10;
    let waveform: number[] = Array.from({ length: 32 }, (_, i) => 0.25 + 0.65 * Math.abs(Math.sin(i * 0.6)));
    try {
      const arrayBuf = await file.arrayBuffer();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      durationSec = Number(decoded.duration.toFixed(2)) || 10;
      const channel = decoded.getChannelData(0);
      const bars = 40;
      const step = Math.max(1, Math.floor(channel.length / bars));
      const peaks: number[] = [];
      for (let i = 0; i < bars; i++) {
        let max = 0;
        const start = i * step;
        for (let j = 0; j < step && start + j < channel.length; j++) {
          const val = Math.abs(channel[start + j]);
          if (val > max) max = val;
        }
        peaks.push(Math.max(0.08, Math.min(1, max)));
      }
      waveform = peaks;
      ctx.close().catch(() => {});
    } catch {
      // Fallback HTMLAudio duration
      durationSec = await new Promise<number>((resolve) => {
        const audio = new Audio(url);
        audio.onloadedmetadata = () => resolve(Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : 10);
        audio.onerror = () => resolve(10);
      });
    }

    return {
      id,
      name: file.name,
      type: "audio",
      url,
      mimeType: file.type || "audio/mpeg",
      durationSec,
      waveform,
      createdAt: Date.now(),
    };
  }

  // Image
  const imgMeta = await new Promise<{ w: number; h: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 1280, h: img.naturalHeight || 720 });
    img.onerror = () => resolve({ w: 1280, h: 720 });
    img.src = url;
  });

  return {
    id,
    name: file.name,
    type: "image",
    url,
    mimeType: file.type || "image/png",
    durationSec: 5,
    width: imgMeta.w,
    height: imgMeta.h,
    thumbnailUrl: url,
    createdAt: Date.now(),
  };
}

/**
 * Generates real playable WAV audio blobs via Web Audio synthesis for built-in stock music & SFX.
 */
export function synthesizeStockAudioAsset(
  preset: "afrobeat-groove" | "lofi-study" | "cinematic-pad" | "whoosh-sfx" | "pop-sfx"
): MediaAsset {
  const sampleRate = 22050;
  const durationSec = preset.endsWith("sfx") ? 1.5 : 8;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let s = 0;
    if (preset === "afrobeat-groove") {
      const beat = (t * 2) % 1;
      const kick = Math.exp(-beat * 14) * Math.sin(2 * Math.PI * (55 + 80 * Math.exp(-beat * 20)) * t);
      const chord = 0.16 * (Math.sin(2 * Math.PI * 261.63 * t) + Math.sin(2 * Math.PI * 329.63 * t) + Math.sin(2 * Math.PI * 392 * t));
      s = kick * 0.45 + chord * (0.6 + 0.4 * Math.sin(2 * Math.PI * 2 * t));
    } else if (preset === "lofi-study") {
      const env = Math.min(1, t * 2) * Math.min(1, (durationSec - t) * 2);
      s = env * 0.22 * (Math.sin(2 * Math.PI * 220 * t) + 0.6 * Math.sin(2 * Math.PI * 277.18 * t) + 0.5 * Math.sin(2 * Math.PI * 329.63 * t));
    } else if (preset === "cinematic-pad") {
      const env = Math.sin((Math.PI * t) / durationSec);
      s = env * 0.28 * (Math.sin(2 * Math.PI * 110 * t) + 0.5 * Math.sin(2 * Math.PI * 164.81 * t) + 0.3 * Math.sin(2 * Math.PI * 220 * t));
    } else if (preset === "whoosh-sfx") {
      const env = Math.sin((Math.PI * t) / durationSec);
      s = env * 0.35 * (Math.random() * 2 - 1) * Math.sin(2 * Math.PI * (180 + 400 * t) * t);
    } else {
      s = Math.exp(-t * 16) * 0.5 * Math.sin(2 * Math.PI * (620 - 240 * t) * t);
    }
    buffer[i] = Math.max(-0.95, Math.min(0.95, s));
  }

  const wavBytes = encodeWavPCM16(buffer, sampleRate);
  const blob = new Blob([wavBytes], { type: "audio/wav" });
  const url = URL.createObjectURL(blob);

  const labelMap: Record<typeof preset, string> = {
    "afrobeat-groove": "Afrobeat Pulse (Stock)",
    "lofi-study": "Lo-Fi Study Groove (Stock)",
    "cinematic-pad": "Cinematic Ambient Pad (Stock)",
    "whoosh-sfx": "Transition Whoosh (SFX)",
    "pop-sfx": "UI Pop (SFX)",
  };

  return {
    id: `med-stk-${Date.now().toString(36)}-${preset}`,
    name: labelMap[preset],
    type: "audio",
    url,
    mimeType: "audio/wav",
    durationSec,
    waveform: Array.from({ length: 32 }, (_, idx) => 0.2 + 0.7 * Math.abs(Math.sin(idx * 0.7 + preset.length))),
    createdAt: Date.now(),
  };
}

function encodeWavPCM16(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const dataLen = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataLen);
  const view = new DataView(buf);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataLen, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataLen, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buf;
}

export function parseSrtOrVttToClips(raw: string, trackId: string): TimelineClip[] {
  const blocks = raw
    .replace(/^WEBVTT.*?\n+/i, "")
    .replace(/\r/g, "")
    .trim()
    .split(/\n\n+/);

  const parseTime = (ts: string): number => {
    const clean = ts.trim().replace(",", ".");
    const parts = clean.split(":").map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return Number(clean) || 0;
  };

  const clips: TimelineClip[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx < 0) continue;
    const [sStr, eStr] = lines[timeIdx].split("-->");
    const start = parseTime(sStr);
    const end = parseTime(eStr);
    const text = lines.slice(timeIdx + 1).join(" ");
    if (!text) continue;
    clips.push({
      id: `sub-${Date.now()}-${clips.length}`,
      trackId,
      type: "subtitle",
      name: text.slice(0, 24),
      startTimeSec: start,
      durationSec: Math.max(0.5, end - start),
      trimStartSec: 0,
      sourceDurationSec: Math.max(0.5, end - start),
      speed: 1,
      volume: 1,
      fadeInSec: 0,
      fadeOutSec: 0,
      transform: { ...DEFAULT_TRANSFORM, y: 36 },
      color: { ...DEFAULT_COLOR },
      effects: [],
      textStyle: {
        text,
        fontFamily: "Inter, sans-serif",
        fontSize: 34,
        fontWeight: 600,
        italic: false,
        color: "#FFFFFF",
        bgColor: "#000000",
        bgOpacity: 0.72,
        align: "center",
        letterSpacing: 0,
        borderRadius: 10,
        shadow: true,
        animation: "fade-in",
      },
    });
  }
  return clips;
}

export function exportClipsToSrt(clips: TimelineClip[]): string {
  const subs = clips
    .filter((c) => c.type === "subtitle" && c.textStyle?.text)
    .sort((a, b) => a.startTimeSec - b.startTimeSec);
  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  };
  return subs
    .map(
      (c, i) =>
        `${i + 1}\n${fmt(c.startTimeSec)} --> ${fmt(c.startTimeSec + c.durationSec)}\n${c.textStyle?.text}`
    )
    .join("\n\n");
}
