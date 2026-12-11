import type { Keyframe, StudioProject, TimelineClip } from "./types";

function applyEasing(t: number, easing: Keyframe["easing"]): number {
  const c = Math.max(0, Math.min(1, t));
  if (easing === "ease-in") return c * c;
  if (easing === "ease-out") return c * (2 - c);
  if (easing === "ease-in-out") return c < 0.5 ? 2 * c * c : -1 + (4 - 2 * c) * c;
  return c;
}

export function interpolateKeyframe(
  clip: TimelineClip,
  prop: string,
  localTimeSec: number,
  fallback: number
): number {
  const list = clip.keyframes?.[prop];
  if (!list || list.length === 0) return fallback;
  const sorted = [...list].sort((a, b) => a.timeOffsetSec - b.timeOffsetSec);
  if (localTimeSec <= sorted[0].timeOffsetSec) return sorted[0].value;
  if (localTimeSec >= sorted[sorted.length - 1].timeOffsetSec) return sorted[sorted.length - 1].value;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (localTimeSec >= a.timeOffsetSec && localTimeSec <= b.timeOffsetSec) {
      const span = Math.max(0.0001, b.timeOffsetSec - a.timeOffsetSec);
      const t = applyEasing((localTimeSec - a.timeOffsetSec) / span, b.easing);
      return a.value + (b.value - a.value) * t;
    }
  }
  return fallback;
}

function buildCssFilter(clip: TimelineClip, localTime: number): string {
  const br = 100 + interpolateKeyframe(clip, "brightness", localTime, clip.color.brightness);
  const ct = 100 + interpolateKeyframe(clip, "contrast", localTime, clip.color.contrast);
  const sat = 100 + interpolateKeyframe(clip, "saturation", localTime, clip.color.saturation);
  const hue = clip.color.hue || 0;
  let blurPx = 0;
  let sepia = 0;
  let grayscale = 0;
  let extraContrast = 0;
  let extraSat = 0;

  for (const fx of clip.effects) {
    if (!fx.enabled) continue;
    const amt = fx.intensity / 100;
    if (fx.type === "blur") blurPx += amt * 14;
    else if (fx.type === "bw") grayscale = Math.max(grayscale, amt * 100);
    else if (fx.type === "vintage") sepia = Math.max(sepia, amt * 75);
    else if (fx.type === "cinematic") {
      extraContrast += amt * 18;
      extraSat += amt * 12;
    } else if (fx.type === "dramatic") {
      extraContrast += amt * 35;
      grayscale = Math.max(grayscale, amt * 40);
    } else if (fx.type === "warm") {
      sepia = Math.max(sepia, amt * 30);
    }
  }

  const parts = [
    `brightness(${Math.max(10, br)}%)`,
    `contrast(${Math.max(10, ct + extraContrast)}%)`,
    `saturate(${Math.max(0, sat + extraSat)}%)`,
  ];
  if (hue !== 0) parts.push(`hue-rotate(${hue}deg)`);
  if (blurPx > 0.1) parts.push(`blur(${blurPx.toFixed(1)}px)`);
  if (sepia > 0.5) parts.push(`sepia(${sepia.toFixed(0)}%)`);
  if (grayscale > 0.5) parts.push(`grayscale(${grayscale.toFixed(0)}%)`);
  return parts.join(" ");
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 255,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [0, 200, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

let chromaCanvas: HTMLCanvasElement | null = null;

function applyChromaKeyToSource(
  source: HTMLVideoElement | HTMLImageElement,
  sw: number,
  sh: number,
  keyColor: string,
  tolerance: number
): HTMLCanvasElement | HTMLVideoElement | HTMLImageElement {
  if (typeof document === "undefined") return source;
  if (!chromaCanvas) chromaCanvas = document.createElement("canvas");
  const w = Math.min(640, sw);
  const h = Math.round((w / Math.max(1, sw)) * sh);
  chromaCanvas.width = w;
  chromaCanvas.height = h;
  const cctx = chromaCanvas.getContext("2d", { willReadFrequently: true });
  if (!cctx) return source;
  cctx.drawImage(source, 0, 0, w, h);
  const imgData = cctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const [kr, kg, kb] = hexToRgb(keyColor);
  const maxDist = 20 + (tolerance / 100) * 190;
  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - kr;
    const dg = data[i + 1] - kg;
    const db = data[i + 2] - kb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < maxDist) {
      data[i + 3] = dist < maxDist * 0.65 ? 0 : Math.round(((dist - maxDist * 0.65) / (maxDist * 0.35)) * 255);
    }
  }
  cctx.putImageData(imgData, 0, 0);
  return chromaCanvas;
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number;
  project: StudioProject;
  mediaElements: Map<string, HTMLVideoElement | HTMLImageElement>;
  safeGuides?: boolean;
  gridGuides?: boolean;
}

export function renderTimelineFrame({
  ctx,
  width,
  height,
  timeSec,
  project,
  mediaElements,
  safeGuides = false,
  gridGuides = false,
}: RenderFrameParams): void {
  // Base black canvas
  ctx.save();
  ctx.fillStyle = "#090a0d";
  ctx.fillRect(0, 0, width, height);

  // Render tracks bottom-to-top (reverse of track list so top track overlays lower tracks)
  const orderedTracks = [...project.tracks].reverse();
  for (const track of orderedTracks) {
    if (track.hidden || track.kind === "audio") continue;

    const activeClips = project.clips.filter(
      (c) =>
        c.trackId === track.id &&
        timeSec >= c.startTimeSec &&
        timeSec <= c.startTimeSec + c.durationSec
    );

    for (const clip of activeClips) {
      const localTime = timeSec - clip.startTimeSec;
      const trans = clip.transitionIn;
      const transDur = trans && trans.type !== "none" ? Math.min(trans.durationSec, clip.durationSec) : 0;
      const tp = transDur > 0 && localTime < transDur ? Math.max(0, Math.min(1, localTime / transDur)) : 1;

      const xPct = interpolateKeyframe(clip, "x", localTime, clip.transform.x);
      const yPct = interpolateKeyframe(clip, "y", localTime, clip.transform.y);
      const scale = interpolateKeyframe(clip, "scale", localTime, clip.transform.scale);
      const rot = interpolateKeyframe(clip, "rotation", localTime, clip.transform.rotation);
      let opacity = interpolateKeyframe(clip, "opacity", localTime, clip.transform.opacity);

      // Transition alpha / offset modifiers
      let tx = (xPct / 100) * width;
      let ty = (yPct / 100) * height;
      let tScale = scale;

      if (trans && tp < 1) {
        if (trans.type === "cross-dissolve" || trans.type === "fade-black" || trans.type === "fade-white") {
          opacity *= tp;
        } else if (trans.type === "slide-left") {
          tx += (1 - tp) * width;
        } else if (trans.type === "slide-right") {
          tx -= (1 - tp) * width;
        } else if (trans.type === "slide-up") {
          ty += (1 - tp) * height;
        } else if (trans.type === "zoom") {
          tScale *= 0.7 + 0.3 * tp;
          opacity *= tp;
        }
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

      // Fade flash overlay for fade-black / fade-white
      if (trans && tp < 1 && (trans.type === "fade-black" || trans.type === "fade-white")) {
        ctx.fillStyle = trans.type === "fade-white" ? `rgba(255,255,255,${1 - tp})` : `rgba(0,0,0,${1 - tp})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Wipe or Circle-Reveal clip mask during transition
      if (trans && tp < 1) {
        if (trans.type === "wipe") {
          ctx.beginPath();
          ctx.rect(0, 0, width * tp, height);
          ctx.clip();
        } else if (trans.type === "circle-reveal") {
          ctx.beginPath();
          ctx.arc(width / 2, height / 2, Math.hypot(width, height) * 0.55 * tp, 0, Math.PI * 2);
          ctx.clip();
        }
      }

      // Apply spatial transform around canvas center
      ctx.translate(width / 2 + tx, height / 2 + ty);
      if (rot !== 0) ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(
        tScale * (clip.transform.flipH ? -1 : 1),
        tScale * (clip.transform.flipV ? -1 : 1)
      );

      // Apply Masking (Rectangle / Circle)
      if (clip.mask && clip.mask.type !== "none") {
        ctx.beginPath();
        if (clip.mask.type === "circle") {
          ctx.arc(0, 0, Math.min(width, height) * 0.36, 0, Math.PI * 2);
        } else {
          ctx.roundRect(-width * 0.4, -height * 0.38, width * 0.8, height * 0.76, 20);
        }
        ctx.clip();
      }

      if ((clip.type === "video" || clip.type === "image") && clip.mediaId) {
        const el = mediaElements.get(clip.mediaId);
        const sw = el instanceof HTMLVideoElement ? el.videoWidth : el instanceof HTMLImageElement ? el.naturalWidth : 0;
        const sh = el instanceof HTMLVideoElement ? el.videoHeight : el instanceof HTMLImageElement ? el.naturalHeight : 0;

        if (el && sw > 0 && sh > 0) {
          const fitScale = Math.min(width / sw, height / sh);
          const drawW = sw * fitScale;
          const drawH = sh * fitScale;

          // Crop bounds
          const cL = (clip.transform.cropLeft / 100) * sw;
          const cR = (clip.transform.cropRight / 100) * sw;
          const cT = (clip.transform.cropTop / 100) * sh;
          const cB = (clip.transform.cropBottom / 100) * sh;
          const cropW = Math.max(10, sw - cL - cR);
          const cropH = Math.max(10, sh - cT - cB);

          ctx.filter = buildCssFilter(clip, localTime);
          const sourceToDraw =
            clip.chromaKey?.enabled
              ? applyChromaKeyToSource(el, sw, sh, clip.chromaKey.keyColor, clip.chromaKey.tolerance)
              : el;

          ctx.drawImage(sourceToDraw, cL, cT, cropW, cropH, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.filter = "none";

          // Pixelate / Vignette / Color Temperature overlays
          if (clip.color.temperature !== 0) {
            ctx.fillStyle =
              clip.color.temperature > 0
                ? `rgba(255, 165, 60, ${Math.abs(clip.color.temperature) / 450})`
                : `rgba(80, 160, 255, ${Math.abs(clip.color.temperature) / 450})`;
            ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
          }
          if (clip.color.vignette > 0) {
            const grad = ctx.createRadialGradient(0, 0, drawW * 0.25, 0, 0, drawW * 0.68);
            grad.addColorStop(0, "rgba(0,0,0,0)");
            grad.addColorStop(1, `rgba(0,0,0,${(clip.color.vignette / 100) * 0.85})`);
            ctx.fillStyle = grad;
            ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
          }
        } else {
          // Solid color placeholder if media not decoded yet
          ctx.fillStyle = clip.colorHex || "#1E1B4B";
          ctx.fillRect(-width / 2, -height / 2, width, height);
        }
      } else if (clip.type === "shape") {
        ctx.fillStyle = clip.colorHex || "#6366F1";
        ctx.beginPath();
        ctx.roundRect(-width * 0.22, -height * 0.16, width * 0.44, height * 0.32, 18);
        ctx.fill();
      } else if ((clip.type === "text" || clip.type === "subtitle") && clip.textStyle) {
        const ts = clip.textStyle;
        const animDur = 0.55;
        const ap = Math.min(1, localTime / animDur);
        let textStr = ts.text;
        let textOffsetY = 0;
        let textScale = 1;

        if (ts.animation === "fade-in") ctx.globalAlpha *= ap;
        else if (ts.animation === "slide-up") {
          ctx.globalAlpha *= ap;
          textOffsetY = (1 - ap) * 36;
        } else if (ts.animation === "zoom-in") {
          textScale = 0.65 + 0.35 * ap;
          ctx.globalAlpha *= ap;
        } else if (ts.animation === "typewriter") {
          const chars = Math.max(1, Math.floor(textStr.length * Math.min(1, localTime / Math.max(0.8, clip.durationSec * 0.65))));
          textStr = textStr.slice(0, chars);
        } else if (ts.animation === "bounce" && ap < 1) {
          textOffsetY = -Math.abs(Math.sin(ap * Math.PI * 2.5)) * 22 * (1 - ap);
        }

        ctx.translate(0, textOffsetY);
        ctx.scale(textScale, textScale);

        const scaledFontSize = Math.round((ts.fontSize / 1080) * height * 1.4);
        ctx.font = `${ts.italic ? "italic " : ""}${ts.fontWeight} ${scaledFontSize}px ${ts.fontFamily}`;
        ctx.textAlign = ts.align;
        ctx.textBaseline = "middle";

        const metrics = ctx.measureText(textStr);
        const padX = Math.round(scaledFontSize * 0.55);
        const padY = Math.round(scaledFontSize * 0.32);
        const boxW = metrics.width + padX * 2;
        const boxH = scaledFontSize + padY * 2;

        if (ts.bgOpacity > 0) {
          const [br, bgc, bb] = hexToRgb(ts.bgColor || "#000000");
          ctx.fillStyle = `rgba(${br}, ${bgc}, ${bb}, ${ts.bgOpacity})`;
          ctx.beginPath();
          const boxX = ts.align === "center" ? -boxW / 2 : ts.align === "left" ? -padX : -boxW + padX;
          ctx.roundRect(boxX, -boxH / 2, boxW, boxH, ts.borderRadius);
          ctx.fill();
        }

        if (ts.shadow) {
          ctx.shadowColor = "rgba(0,0,0,0.65)";
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
        }
        ctx.fillStyle = ts.color || "#FFFFFF";
        ctx.fillText(textStr, 0, ts.subtitle ? -scaledFontSize * 0.28 : 0);

        if (ts.subtitle) {
          const subSize = Math.round(scaledFontSize * 0.52);
          ctx.font = `400 ${subSize}px ${ts.fontFamily}`;
          ctx.fillStyle = "rgba(255,255,255,0.86)";
          ctx.fillText(ts.subtitle, 0, scaledFontSize * 0.55);
        }
      }

      ctx.restore();
    }
  }

  // Optional Preview Guides (Safe Areas + Rule-of-Thirds Grid)
  if (gridGuides) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo((width * i) / 3, 0);
      ctx.lineTo((width * i) / 3, height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (height * i) / 3);
      ctx.lineTo(width, (height * i) / 3);
      ctx.stroke();
    }
  }
  if (safeGuides) {
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(width * 0.05, height * 0.05, width * 0.9, height * 0.9);
    ctx.strokeRect(width * 0.1, height * 0.1, width * 0.8, height * 0.8);
    ctx.setLineDash([]);
  }

  ctx.restore();
}
