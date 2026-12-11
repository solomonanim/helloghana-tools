import { renderTimelineFrame } from "./compositor";
import type { ResolutionId, StudioProject } from "./types";
import { RESOLUTION_MAP } from "./types";

export interface ExportOptions {
  resolution: ResolutionId;
  fps: number;
  videoBitrateMbps: number;
  format: "webm-vp9" | "webm-vp8";
  onProgress: (info: { pct: number; stage: string; etaSec: number }) => void;
  signal: AbortSignal;
}

export async function exportProjectToVideo(
  project: StudioProject,
  options: ExportOptions
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const dims = RESOLUTION_MAP[project.aspectRatio][options.resolution];
  const totalDur = Math.max(
    1,
    project.clips.reduce((m, c) => Math.max(m, c.startTimeSec + c.durationSec), 0)
  );

  const canvas = document.createElement("canvas");
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize 2D export canvas.");

  options.onProgress({ pct: 2, stage: "Decoding project media...", etaSec: Math.ceil(totalDur) });

  // Preload media elements for rendering
  const mediaElements = new Map<string, HTMLVideoElement | HTMLImageElement>();
  const audioBuffers = new Map<string, AudioBuffer>();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();

  for (const asset of project.media) {
    if (options.signal.aborted) throw new Error("Export cancelled");
    if (asset.type === "image") {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = asset.url;
      await img.decode().catch(() => {});
      mediaElements.set(asset.id, img);
    } else if (asset.type === "video") {
      const vid = document.createElement("video");
      vid.crossOrigin = "anonymous";
      vid.src = asset.url;
      vid.muted = true;
      vid.playsInline = true;
      await new Promise<void>((res) => {
        vid.onloadeddata = () => res();
        vid.onerror = () => res();
      });
      mediaElements.set(asset.id, vid);
      try {
        const resp = await fetch(asset.url);
        const ab = await resp.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(ab);
        audioBuffers.set(asset.id, decoded);
      } catch {
        // silent video or undecodable audio track
      }
    } else if (asset.type === "audio") {
      try {
        const resp = await fetch(asset.url);
        const ab = await resp.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(ab);
        audioBuffers.set(asset.id, decoded);
      } catch {
        // ignore
      }
    }
  }

  // Mix multi-track audio into MediaStreamAudioDestinationNode
  const audioDest = audioCtx.createMediaStreamDestination();
  const hasSolo = project.tracks.some((t) => t.solo);
  const scheduledSources: AudioBufferSourceNode[] = [];
  const startAudioTime = audioCtx.currentTime + 0.08;

  for (const clip of project.clips) {
    if (!clip.mediaId || clip.muted) continue;
    const track = project.tracks.find((t) => t.id === clip.trackId);
    if (!track || track.muted || (hasSolo && !track.solo)) continue;
    const buf = audioBuffers.get(clip.mediaId);
    if (!buf) continue;

    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.25, Math.min(4, clip.speed || 1));

    const gain = audioCtx.createGain();
    const vol = Math.max(0, Math.min(2, clip.volume * track.volume));
    const clipStart = startAudioTime + clip.startTimeSec;
    const clipEnd = clipStart + clip.durationSec;

    if (clip.fadeInSec > 0) {
      gain.gain.setValueAtTime(0.001, clipStart);
      gain.gain.linearRampToValueAtTime(vol, clipStart + Math.min(clip.fadeInSec, clip.durationSec / 2));
    } else {
      gain.gain.setValueAtTime(vol, clipStart);
    }
    if (clip.fadeOutSec > 0) {
      const fadeStart = Math.max(clipStart, clipEnd - Math.min(clip.fadeOutSec, clip.durationSec / 2));
      gain.gain.setValueAtTime(vol, fadeStart);
      gain.gain.linearRampToValueAtTime(0.001, clipEnd);
    }

    src.connect(gain);
    gain.connect(audioDest);
    const offset = Math.max(0, Math.min(buf.duration - 0.05, clip.trimStartSec));
    src.start(clipStart, offset, clip.durationSec * (clip.speed || 1));
    scheduledSources.push(src);
  }

  const canvasStream = canvas.captureStream(options.fps);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const preferredMime =
    options.format === "webm-vp9"
      ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp9", "video/webm"]
      : ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp8", "video/webm"];
  const mimeType = preferredMime.find((m) => MediaRecorder.isTypeSupported(m));
  if (!mimeType) {
    audioCtx.close().catch(() => {});
    throw new Error("Browser MediaRecorder WebM encoding is not supported.");
  }

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: options.videoBitrateMbps * 1_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => reject(new Error("MediaRecorder failed during export."));
  });

  recorder.start(250);
  const renderStart = performance.now();

  try {
    await new Promise<void>((resolve, reject) => {
      const step = () => {
        if (options.signal.aborted) {
          reject(new Error("Export cancelled"));
          return;
        }
        const elapsed = (performance.now() - renderStart) / 1000;
        const t = Math.min(totalDur, elapsed);

        // Sync active video elements to timeline time
        for (const clip of project.clips) {
          if (clip.type === "video" && clip.mediaId) {
            const el = mediaElements.get(clip.mediaId);
            if (el instanceof HTMLVideoElement) {
              const active = t >= clip.startTimeSec && t <= clip.startTimeSec + clip.durationSec;
              if (active) {
                const target = clip.trimStartSec + (t - clip.startTimeSec) * (clip.speed || 1);
                if (el.paused) {
                  el.currentTime = target;
                  el.play().catch(() => {});
                } else if (Math.abs(el.currentTime - target) > 0.35) {
                  el.currentTime = target;
                }
              } else if (!el.paused) {
                el.pause();
              }
            }
          }
        }

        renderTimelineFrame({
          ctx,
          width: dims.w,
          height: dims.h,
          timeSec: t,
          project,
          mediaElements,
        });

        const pct = Math.min(99, Math.round((t / totalDur) * 100));
        options.onProgress({
          pct,
          stage: `Rendering ${dims.w}×${dims.h} @ ${options.fps}fps...`,
          etaSec: Math.max(0, Math.ceil(totalDur - t)),
        });

        if (t >= totalDur) {
          resolve();
        } else {
          window.requestAnimationFrame(step);
        }
      };
      window.requestAnimationFrame(step);
    });
  } finally {
    scheduledSources.forEach((s) => {
      try {
        s.stop();
      } catch {
        // ignore
      }
    });
    mediaElements.forEach((el) => {
      if (el instanceof HTMLVideoElement) el.pause();
    });
    if (recorder.state !== "inactive") recorder.stop();
    canvasStream.getTracks().forEach((tr) => tr.stop());
    audioCtx.close().catch(() => {});
  }

  const blob = await stopped;
  options.onProgress({ pct: 100, stage: "Export complete", etaSec: 0 });
  return {
    blob,
    filename: `${project.title.replace(/[^a-z0-9_-]+/gi, "_") || "export"}.webm`,
    mimeType,
  };
}
