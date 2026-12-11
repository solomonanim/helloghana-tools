import { downloadBlob } from "@/lib/utils";
import type { SlideData } from "./types";

function stripHash(hex?: string, fallback = "FFFFFF"): string {
  if (!hex) return fallback;
  return hex.replace("#", "").toUpperCase().slice(0, 6);
}

export async function exportSlidesToPptx(deckTitle: string, slides: SlideData[]) {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.title = deckTitle;
  pptx.layout = "LAYOUT_16x9"; // 10 x 5.625 inches
  const shapeNames: Record<string, string> = {
    rect: "rect",
    rounded: "roundRect",
    circle: "ellipse",
    line: "line",
    "framed-card": "rect",
    "arrow-right": "rightArrow",
    "arrow-left": "leftArrow",
    triangle: "triangle",
    star: "star5",
    callout: "wedgeRoundRectCallout",
  };

  for (const s of slides) {
    const slide = pptx.addSlide();
    slide.background = { color: stripHash(s.background, "FFFFFF") };

    for (const el of s.elements) {
      const x = (el.x / 100) * 10;
      const y = (el.y / 100) * 5.625;
      const w = (el.w / 100) * 10;
      const h = (el.h / 100) * 5.625;

      if (el.type === "shape") {
        const shapeType = shapeNames[el.shapeKind || "rect"] || "rect";
        const isLine = el.shapeKind === "line";
        const shapeOptions = {
          x,
          y,
          w,
          h,
          rotate: el.rotate || 0,
          flipH: !!el.flipX,
          flipV: !!el.flipY,
          fill: isLine ? { color: stripHash(el.fill, "F05A5B"), transparency: 100 } : { color: stripHash(el.fill, "F05A5B") },
          line: {
            color: stripHash(el.borderColor || (isLine ? el.fill : undefined), "F05A5B"),
            width: el.borderWidth || (isLine ? 2 : 0),
            dashType: (el.borderStyle === "dashed" ? "dash" : el.borderStyle === "dotted" ? "sysDot" : "solid") as "dash" | "sysDot" | "solid",
            transparency: el.borderColor === "transparent" ? 100 : 0,
          },
        };
        slide.addShape(shapeType as never, shapeOptions);
        if (el.shapeKind === "framed-card") {
          slide.addShape("rect", {
            x: x + w * 0.06,
            y: y + h * 0.06,
            w: w * 0.88,
            h: h * 0.88,
            fill: { color: stripHash(el.fill, "F05A5B"), transparency: 100 },
            line: { color: stripHash(el.borderColor, "FFFFFF"), width: 1.5 },
          });
        }
      } else if (el.type === "text" && el.text) {
        slide.addText(el.text, {
          x,
          y,
          w,
          h,
          fontSize: Math.round((el.fontSize || 20) * 0.72),
          fontFace: el.fontFamily || "Arial",
          bold: !!el.bold,
          italic: !!el.italic,
          underline: el.underline ? { style: "sng" } : undefined,
          strike: !!el.strike,
          charSpacing: el.letterSpacing || 0,
          breakLine: false,
          align: el.align || "left",
          color: stripHash(el.color, "1F2937"),
          valign: el.valign || "top",
          rotate: el.rotate || 0,
          flipH: !!el.flipX,
          flipV: !!el.flipY,
          margin: 0,
          fit: "shrink",
          lineSpacingMultiple: el.lineHeight || 1,
        });
      } else if (el.type === "image" && el.src) {
        try {
          slide.addImage({ data: el.src, x, y, w, h });
        } catch {
          console.warn("Skipping an image that could not be embedded in the PowerPoint export.");
        }
      } else if (el.type === "table" && el.rows?.length) {
        const rows = el.rows.map((row, rowIndex) => row.map((text) => ({
          text,
          options: rowIndex === 0
            ? { bold: true, color: "FFFFFF", fill: { color: stripHash(s.background === "#ffffff" ? "1F2937" : s.background) } }
            : { color: "1F2937", fill: { color: "FFFFFF" } },
        })));
        slide.addTable(rows, {
          x, y, w, h,
          border: { type: "solid", color: "D1D5DB", pt: 1 },
          margin: 0.04,
          fontSize: 10,
          color: "1F2937",
        });
      }
    }

    if (s.notes) slide.addNotes(s.notes);
  }

  await pptx.writeFile({ fileName: `${deckTitle.replace(/[^a-z0-9]+/gi, "_") || "Presentation"}.pptx` });
}

async function renderSlideToCanvas(slide: SlideData, width = 1280, height = 720) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas rendering is unavailable in this browser.");
  ctx.fillStyle = slide.background || "#ffffff";
  ctx.fillRect(0, 0, width, height);

  for (const el of slide.elements) {
    const x = (el.x / 100) * width;
    const y = (el.y / 100) * height;
    const w = (el.w / 100) * width;
    const h = (el.h / 100) * height;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(((el.rotate || 0) * Math.PI) / 180);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    const left = -w / 2;
    const top = -h / 2;

    if (el.type === "shape") {
      ctx.fillStyle = el.fill || "#f05a5b";
      ctx.strokeStyle = el.borderColor && el.borderColor !== "transparent" ? el.borderColor : ctx.fillStyle;
      ctx.lineWidth = el.borderWidth || (el.shapeKind === "line" ? 3 : 0);
      if (el.shapeKind === "line") {
        ctx.beginPath(); ctx.moveTo(left, 0); ctx.lineTo(left + w, 0); ctx.stroke();
      } else if (el.shapeKind === "circle") {
        ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
      } else if (el.shapeKind === "triangle" || el.shapeKind === "star" || el.shapeKind?.startsWith("arrow") || el.shapeKind === "callout") {
        ctx.beginPath();
        if (el.shapeKind === "triangle") {
          ctx.moveTo(0, top); ctx.lineTo(left + w, top + h); ctx.lineTo(left, top + h);
        } else if (el.shapeKind === "star") {
          for (let i = 0; i < 10; i++) {
            const radius = i % 2 ? Math.min(w, h) * 0.22 : Math.min(w, h) * 0.48;
            const angle = -Math.PI / 2 + (i * Math.PI) / 5;
            const px = Math.cos(angle) * radius; const py = Math.sin(angle) * radius;
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
        } else if (el.shapeKind === "arrow-left" || el.shapeKind === "arrow-right") {
          const sign = el.shapeKind === "arrow-left" ? -1 : 1;
          ctx.moveTo(sign * left, top + h * 0.28); ctx.lineTo(sign * (left + w * 0.58), top + h * 0.28);
          ctx.lineTo(sign * (left + w * 0.58), top); ctx.lineTo(sign * (left + w), 0);
          ctx.lineTo(sign * (left + w * 0.58), top + h); ctx.lineTo(sign * (left + w * 0.58), top + h * 0.72);
          ctx.lineTo(sign * left, top + h * 0.72);
        } else {
          ctx.roundRect(left, top, w, h * 0.84, Math.min(18, h * 0.12));
          ctx.moveTo(left + w * 0.28, top + h * 0.84); ctx.lineTo(left + w * 0.18, top + h); ctx.lineTo(left + w * 0.45, top + h * 0.84);
        }
        ctx.closePath(); ctx.fill();
      } else if (el.shapeKind === "rounded" || el.shapeKind === "framed-card") {
        ctx.beginPath(); ctx.roundRect(left, top, w, h, el.shapeKind === "rounded" ? 16 : 0); ctx.fill();
        if (el.shapeKind === "framed-card") {
          ctx.strokeStyle = el.borderColor || "#ffffff"; ctx.lineWidth = Math.max(2, width / 320);
          ctx.strokeRect(left + w * 0.06, top + h * 0.06, w * 0.88, h * 0.88);
        }
      } else {
        ctx.fillRect(left, top, w, h);
      }
      if (el.borderWidth && el.borderColor && el.borderColor !== "transparent" && el.shapeKind !== "line" && el.shapeKind !== "framed-card") {
        ctx.strokeRect(left, top, w, h);
      }
    } else if (el.type === "image" && el.src) {
      try {
        const img = new Image();
        if (!el.src.startsWith("data:")) img.crossOrigin = "anonymous";
        img.src = el.src;
        await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("Image could not be loaded")); });
        ctx.drawImage(img, left, top, w, h);
      } catch (error) {
        console.warn("Skipping an image that could not be rendered for export.", error);
      }
    } else if (el.type === "table" && el.rows?.length) {
      const rows = el.rows.length; const cols = Math.max(1, ...el.rows.map((row) => row.length));
      const cellW = w / cols; const cellH = h / rows;
      ctx.font = `${width / 100}px Arial`; ctx.textBaseline = "middle";
      el.rows.forEach((row, ri) => row.forEach((cell, ci) => {
        const cx = left + ci * cellW; const cy = top + ri * cellH;
        ctx.fillStyle = ri === 0 ? "#e5e7eb" : "#ffffff"; ctx.fillRect(cx, cy, cellW, cellH);
        ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cellW, cellH);
        ctx.fillStyle = "#1f2937"; ctx.fillText(cell, cx + cellW * 0.04, cy + cellH / 2, cellW * 0.92);
      }));
    } else if (el.type === "text" && el.text) {
      const fs = (el.fontSize || 20) * (width / 960);
      const ff = el.fontFamily ? `"${el.fontFamily}", sans-serif` : "Arial";
      ctx.font = `${el.italic ? "italic " : ""}${el.bold ? "bold " : ""}${fs}px ${ff}`;
      ctx.fillStyle = el.color || "#1f2937";
      ctx.textAlign = el.align === "center" ? "center" : el.align === "right" ? "right" : "left";
      ctx.textBaseline = "top";
      const xText = el.align === "center" ? 0 : el.align === "right" ? w / 2 : left;
      const maxWidth = w * 0.96;
      const lines: string[] = [];
      for (const paragraph of el.text.split("\n")) {
        let line = "";
        for (const word of paragraph.split(/\s+/)) {
          const candidate = line ? `${line} ${word}` : word;
          if (line && ctx.measureText(candidate).width > maxWidth) { lines.push(line); line = word; }
          else line = candidate;
        }
        lines.push(line);
      }
      const lineHeight = fs * (el.lineHeight || 1.35);
      const blockH = lines.length * lineHeight;
      const yText = el.valign === "middle" ? -blockH / 2 : el.valign === "bottom" ? h / 2 - blockH : top;
      lines.forEach((line, idx) => ctx.fillText(line, xText, yText + idx * lineHeight, maxWidth));
      if (el.underline || el.strike) {
        ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1, fs / 18);
        const widthText = lines.length ? Math.min(maxWidth, ctx.measureText(lines[0]).width) : 0;
        const start = el.align === "center" ? -widthText / 2 : el.align === "right" ? w / 2 - widthText : left;
        const yLine = yText + (el.strike ? fs * 0.55 : fs * 1.05);
        ctx.beginPath(); ctx.moveTo(start, yLine); ctx.lineTo(start + widthText, yLine); ctx.stroke();
      }
    }
    ctx.restore();
  }
  return canvas;
}

export async function exportSlidesToPdf(deckTitle: string, slides: SlideData[]) {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  for (const slide of slides) {
    const canvas = await renderSlideToCanvas(slide, 1280, 720);
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not render PDF page.")), "image/png"));
    const image = await pdf.embedPng(await png.arrayBuffer());
    const page = pdf.addPage([1280, 720]);
    page.drawImage(image, { x: 0, y: 0, width: 1280, height: 720 });
  }
  const pdfBytes = await pdf.save();
  downloadBlob(new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }), `${deckTitle.replace(/[^a-z0-9]+/gi, "_") || "Presentation"}.pdf`);
}

export async function exportSlideToImage(
  slide: SlideData,
  filename: string,
  format: "image/png" | "image/jpeg"
) {
  const canvas = await renderSlideToCanvas(slide);
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, filename);
  }, format, 0.94);
}

export function exportSlideToSvg(slide: SlideData, filename: string) {
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">`,
    `<rect width="960" height="540" fill="${slide.background || "#ffffff"}" />`,
  ];

  for (const el of slide.elements) {
    const x = (el.x / 100) * 960;
    const y = (el.y / 100) * 540;
    const w = (el.w / 100) * 960;
    const h = (el.h / 100) * 540;
    if (el.type === "shape") {
      if (el.shapeKind === "circle") {
        parts.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${el.fill || "#f05a5b"}" />`);
      } else {
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${el.fill || "#f05a5b"}" />`);
        if (el.shapeKind === "framed-card") {
          parts.push(`<rect x="${x + 20}" y="${y + 20}" width="${w - 40}" height="${h - 40}" fill="none" stroke="${el.borderColor || "#ffffff"}" stroke-width="3" />`);
        }
      }
    } else if (el.type === "text" && el.text) {
      const fs = el.fontSize || 20;
      const anchor = el.align === "center" ? "middle" : el.align === "right" ? "end" : "start";
      const tx = el.align === "center" ? x + w / 2 : el.align === "right" ? x + w : x;
      const safeLines = el.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").split("\n");
      safeLines.forEach((line, idx) => {
        parts.push(
          `<text x="${tx}" y="${y + fs + idx * fs * 1.35}" font-family="${el.fontFamily || "sans-serif"}" font-size="${fs}" font-weight="${el.bold ? "700" : "400"}" fill="${el.color || "#1f2937"}" text-anchor="${anchor}">${line}</text>`
        );
      });
    }
  }
  parts.push("</svg>");
  downloadBlob(new Blob([parts.join("\n")], { type: "image/svg+xml" }), filename);
}

export function exportSlidesToTxt(deckTitle: string, slides: SlideData[]) {
  const txt = slides
    .map((s, i) => {
      const body = s.elements
        .filter((e) => e.type === "text" && e.text)
        .map((e) => e.text)
        .join("\n");
      return `=== Slide ${i + 1} ===\n${body}${s.notes ? `\n[Notes]: ${s.notes}` : ""}`;
    })
    .join("\n\n");
  downloadBlob(new Blob([txt], { type: "text/plain" }), `${deckTitle.replace(/[^a-z0-9]+/gi, "_")}.txt`);
}
