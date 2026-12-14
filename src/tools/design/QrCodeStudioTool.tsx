"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import JSZip from "jszip";
import {
  Check,
  Copy,
  Download,
  FileArchive,
  Globe,
  Image as ImageIcon,
  Layers,
  Mail,
  MessageCircle,
  QrCode,
  ScanLine,
  Sparkles,
  Trash2,
  Type,
  UserSquare2,
  Wallet,
  Wifi,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { cn } from "@/lib/utils";

type QrMode = "single" | "batch" | "scan";
type PayloadType = "url" | "text" | "wifi" | "vcard" | "whatsapp" | "email" | "momo";
type ErrorLevel = "L" | "M" | "Q" | "H";

interface SavedQrItem {
  id: string;
  label: string;
  payload: string;
  type: PayloadType;
  fgColor: string;
  bgColor: string;
  createdAt: number;
}

const COLOR_PRESETS = [
  { name: "Classic", fg: "#111827", bg: "#ffffff" },
  { name: "Royal Blue", fg: "#1d4ed8", bg: "#ffffff" },
  { name: "Emerald", fg: "#047857", bg: "#ffffff" },
  { name: "Crimson", fg: "#be123c", bg: "#ffffff" },
  { name: "Dark Mode", fg: "#f8fafc", bg: "#0f172a" },
];

const PAYLOAD_TABS: Array<{
  id: PayloadType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "url", label: "URL", icon: Globe },
  { id: "text", label: "Text", icon: Type },
  { id: "wifi", label: "Wi-Fi", icon: Wifi },
  { id: "vcard", label: "vCard", icon: UserSquare2 },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "email", label: "Email", icon: Mail },
  { id: "momo", label: "MoMo / Pay", icon: Wallet },
];

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function QrCodeStudioTool({
  attachedFiles,
  initialPrompt,
  onSaveProject,
}: ToolWorkspaceProps) {
  const [workspaceMode, setWorkspaceMode] = useState<QrMode>("single");
  const [payloadType, setPayloadType] = useState<PayloadType>("url");

  // Single payload fields
  const [urlValue, setUrlValue] = useState("https://toolx.helloghana.app");
  const [textValue, setTextValue] = useState("Welcome to Toolx — Hello Ghana!");
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiAuth, setWifiAuth] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [wifiHidden, setWifiHidden] = useState(false);

  const [vcardName, setVcardName] = useState("");
  const [vcardPhone, setVcardPhone] = useState("");
  const [vcardEmail, setVcardEmail] = useState("");
  const [vcardOrg, setVcardOrg] = useState("");
  const [vcardUrl, setVcardUrl] = useState("");

  const [waPhone, setWaPhone] = useState("233");
  const [waMessage, setWaMessage] = useState("Hello!");

  const [emailTo, setEmailTo] = useState("");
  const [emailSubj, setEmailSubj] = useState("");
  const [emailBody, setEmailBody] = useState("");

  const [momoName, setMomoName] = useState("");
  const [momoNumber, setMomoNumber] = useState("");
  const [momoAmount, setMomoAmount] = useState("");
  const [momoRef, setMomoRef] = useState("");

  // Styling options
  const [fgColor, setFgColor] = useState("#111827");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [errorLevel, setErrorLevel] = useState<ErrorLevel>("M");
  const [sizePx, setSizePx] = useState<number>(512);
  const [margin, setMargin] = useState<number>(2);
  const [caption, setCaption] = useState("");
  const [logoOverlay, setLogoOverlay] = useState<"none" | "toolx" | "custom">("none");
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);

  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedQrItem[]>([]);

  // Batch mode
  const [batchInput, setBatchInput] = useState(
    "Toolx Home, https://toolx.helloghana.app\nPrivacy Policy, https://toolx.helloghana.app/privacy\nTerms of Service, https://toolx.helloghana.app/terms"
  );
  const [batchGenerating, setBatchGenerating] = useState(false);
  const [batchPreviews, setBatchPreviews] = useState<
    Array<{ label: string; payload: string; dataUrl: string }>
  >([]);

  // Scan mode
  const [scanResult, setScanResult] = useState<string>("");
  const [scanError, setScanError] = useState<string>("");
  const [scanPreview, setScanPreview] = useState<string>("");

  const logoInputRef = useRef<HTMLInputElement>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Load saved QR codes for current user
  useEffect(() => {
    getKV<SavedQrItem[]>("hg_qr_history", []).then((items) => {
      if (Array.isArray(items)) setSavedItems(items);
    });
  }, []);

  // Pre-fill from initialPrompt if provided
  useEffect(() => {
    if (!initialPrompt) return;
    const trimmed = initialPrompt.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      setPayloadType("url");
      setUrlValue(trimmed);
    } else if (/wi-?fi/i.test(trimmed)) {
      setPayloadType("wifi");
    } else if (/vcard|contact/i.test(trimmed)) {
      setPayloadType("vcard");
    } else if (/momo|payment/i.test(trimmed)) {
      setPayloadType("momo");
    }
  }, [initialPrompt]);

  // Handle attached image in scan mode
  useEffect(() => {
    if (attachedFiles && attachedFiles.length > 0) {
      const img = attachedFiles.find((f) => f.type.startsWith("image/"));
      if (img) {
        setWorkspaceMode("scan");
        void handleScanFile(img);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedFiles]);

  const activePayload = useMemo(() => {
    switch (payloadType) {
      case "url":
        return urlValue.trim() || "https://toolx.helloghana.app";
      case "text":
        return textValue || " ";
      case "wifi": {
        const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
        return `WIFI:T:${wifiAuth};S:${esc(wifiSsid || "CampusWiFi")};P:${
          wifiAuth === "nopass" ? "" : esc(wifiPass)
        };H:${wifiHidden ? "true" : "false"};;`;
      }
      case "vcard":
        return [
          "BEGIN:VCARD",
          "VERSION:3.0",
          `FN:${vcardName || "Toolx User"}`,
          vcardOrg ? `ORG:${vcardOrg}` : "",
          vcardPhone ? `TEL:${vcardPhone}` : "",
          vcardEmail ? `EMAIL:${vcardEmail}` : "",
          vcardUrl ? `URL:${vcardUrl}` : "",
          "END:VCARD",
        ]
          .filter(Boolean)
          .join("\n");
      case "whatsapp": {
        const digits = waPhone.replace(/[^0-9]/g, "") || "233";
        const msg = encodeURIComponent(waMessage.trim());
        return msg ? `https://wa.me/${digits}?text=${msg}` : `https://wa.me/${digits}`;
      }
      case "email": {
        const params = new URLSearchParams();
        if (emailSubj.trim()) params.set("subject", emailSubj.trim());
        if (emailBody.trim()) params.set("body", emailBody.trim());
        const qs = params.toString();
        return `mailto:${emailTo.trim()}${qs ? `?${qs}` : ""}`;
      }
      case "momo":
        return [
          "MTN MoMo / Ghana Pay",
          momoName ? `Name: ${momoName}` : "",
          momoNumber ? `Number: ${momoNumber}` : "Number: 024XXXXXXX",
          momoAmount ? `Amount: GHS ${momoAmount}` : "",
          momoRef ? `Ref: ${momoRef}` : "",
        ]
          .filter(Boolean)
          .join(" | ");
    }
  }, [
    payloadType,
    urlValue,
    textValue,
    wifiAuth,
    wifiSsid,
    wifiPass,
    wifiHidden,
    vcardName,
    vcardOrg,
    vcardPhone,
    vcardEmail,
    vcardUrl,
    waPhone,
    waMessage,
    emailTo,
    emailSubj,
    emailBody,
    momoName,
    momoNumber,
    momoAmount,
    momoRef,
  ]);

  // Render QR PNG + SVG whenever payload or styling changes
  useEffect(() => {
    let cancelled = false;
    const effectiveLevel: ErrorLevel =
      logoOverlay !== "none" && (errorLevel === "L" || errorLevel === "M")
        ? "H"
        : errorLevel;

    async function renderQr() {
      try {
        const svg = await QRCode.toString(activePayload, {
          type: "svg",
          errorCorrectionLevel: effectiveLevel,
          margin,
          color: { dark: fgColor, light: bgColor },
        });
        if (!cancelled) setSvgMarkup(svg);

        const baseUrl = await QRCode.toDataURL(activePayload, {
          errorCorrectionLevel: effectiveLevel,
          width: sizePx,
          margin,
          color: { dark: fgColor, light: bgColor },
        });

        if (logoOverlay === "none" && !caption.trim()) {
          if (!cancelled) setPngDataUrl(baseUrl);
          return;
        }

        // Composite optional center logo and/or bottom caption on canvas
        const qrImg = new Image();
        qrImg.onload = () => {
          if (cancelled) return;
          const extraHeight = caption.trim() ? Math.round(sizePx * 0.14) : 0;
          const canvas = document.createElement("canvas");
          canvas.width = sizePx;
          canvas.height = sizePx + extraHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            setPngDataUrl(baseUrl);
            return;
          }
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(qrImg, 0, 0, sizePx, sizePx);

          const drawCaption = () => {
            if (caption.trim()) {
              ctx.fillStyle = fgColor;
              ctx.font = `600 ${Math.max(14, Math.round(sizePx * 0.052))}px system-ui, sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(
                caption.trim(),
                sizePx / 2,
                sizePx + extraHeight / 2 - 4,
                sizePx - 32
              );
            }
            if (!cancelled) setPngDataUrl(canvas.toDataURL("image/png"));
          };

          const logoSrc =
            logoOverlay === "toolx"
              ? "/Toolx%20%20-%20HelloGhana%20-%20Logo.png"
              : logoOverlay === "custom"
              ? customLogoUrl
              : null;

          if (logoSrc) {
            const logoImg = new Image();
            logoImg.crossOrigin = "anonymous";
            logoImg.onload = () => {
              const box = Math.round(sizePx * 0.22);
              const pad = Math.round(box * 0.14);
              const x = (sizePx - box) / 2;
              const y = (sizePx - box) / 2;
              ctx.fillStyle = bgColor;
              ctx.beginPath();
              ctx.roundRect(x - pad, y - pad, box + pad * 2, box + pad * 2, 16);
              ctx.fill();
              ctx.drawImage(logoImg, x, y, box, box);
              drawCaption();
            };
            logoImg.onerror = drawCaption;
            logoImg.src = logoSrc;
          } else {
            drawCaption();
          }
        };
        qrImg.src = baseUrl;
      } catch {
        // ignore invalid intermediate inputs
      }
    }

    void renderQr();
    return () => {
      cancelled = true;
    };
  }, [activePayload, fgColor, bgColor, errorLevel, sizePx, margin, caption, logoOverlay, customLogoUrl]);

  // Batch preview generator
  const handleGenerateBatch = useCallback(async () => {
    const lines = batchInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 50);
    if (lines.length === 0) return;
    setBatchGenerating(true);
    try {
      const results: Array<{ label: string; payload: string; dataUrl: string }> = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const commaIdx = line.indexOf(",");
        const label =
          commaIdx > 0 ? line.slice(0, commaIdx).trim() : `QR-${i + 1}`;
        const payload =
          commaIdx > 0 ? line.slice(commaIdx + 1).trim() : line;
        const dataUrl = await QRCode.toDataURL(payload || label, {
          width: 512,
          margin: 2,
          color: { dark: fgColor, light: bgColor },
        });
        results.push({ label: label || `QR-${i + 1}`, payload, dataUrl });
      }
      setBatchPreviews(results);
    } finally {
      setBatchGenerating(false);
    }
  }, [batchInput, fgColor, bgColor]);

  const handleDownloadBatchZip = async () => {
    if (batchPreviews.length === 0) return;
    const zip = new JSZip();
    batchPreviews.forEach((item, idx) => {
      const base64 = item.dataUrl.split(",")[1];
      if (!base64) return;
      const safeName = item.label
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-|-$/g, "");
      zip.file(`${safeName || `qr-${idx + 1}`}.png`, base64, { base64: true });
    });
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "toolx-qr-batch.zip");
  };

  const handleScanFile = async (file: File) => {
    setScanError("");
    setScanResult("");
    const url = URL.createObjectURL(file);
    setScanPreview(url);

    try {
      const win = window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (img: ImageBitmap) => Promise<Array<{ rawValue: string }>>;
        };
      };
      if (!win.BarcodeDetector) {
        setScanError(
          "Your browser does not support native BarcodeDetector. Try Chrome, Edge, or Android Chrome."
        );
        return;
      }
      const bitmap = await createImageBitmap(file);
      const detector = new win.BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(bitmap);
      if (codes.length > 0 && codes[0]?.rawValue) {
        setScanResult(codes[0].rawValue);
      } else {
        setScanError("No QR code detected in this image. Try a clearer crop.");
      }
    } catch {
      setScanError("Could not decode QR code from this image.");
    }
  };

  const handleSaveToHistory = () => {
    const label =
      caption.trim() ||
      (payloadType === "url"
        ? urlValue.replace(/^https?:\/\//i, "").slice(0, 32)
        : payloadType.toUpperCase());
    const item: SavedQrItem = {
      id: `qr-${Date.now()}`,
      label: label || "QR Code",
      payload: activePayload,
      type: payloadType,
      fgColor,
      bgColor,
      createdAt: Date.now(),
    };
    const next = [item, ...savedItems].slice(0, 20);
    setSavedItems(next);
    setKV("hg_qr_history", next);
    onSaveProject?.(`QR: ${item.label}`, item.payload.slice(0, 80), item);
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(activePayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto px-4 sm:px-8 pb-12">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header & Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <QrCode className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              <span>QR Code Studio</span>
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Create custom PNG/SVG QR codes, batch ZIP packs, or scan QR images locally.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-full bg-white/90 dark:bg-[#1e1f20]/90 border border-gray-200/80 dark:border-white/10 shadow-xs">
            <button
              type="button"
              onClick={() => setWorkspaceMode("single")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors",
                workspaceMode === "single"
                  ? "bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]"
                  : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              )}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generator</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode("batch")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors",
                workspaceMode === "batch"
                  ? "bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]"
                  : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              )}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Batch ZIP</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode("scan")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors",
                workspaceMode === "scan"
                  ? "bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]"
                  : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              )}
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>Scan Image</span>
            </button>
          </div>
        </div>

        {/* MODE 1: SINGLE QR GENERATOR */}
        {workspaceMode === "single" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls */}
            <div className="lg:col-span-7 space-y-5">
              {/* Payload Type Tabs */}
              <div className="rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 p-4 shadow-xs space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {PAYLOAD_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = payloadType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPayloadType(tab.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                          active
                            ? "bg-[#fde293] border-amber-300 text-gray-900 font-semibold"
                            : "bg-gray-50 dark:bg-white/5 border-gray-200/70 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
                        )}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Payload Form */}
                {payloadType === "url" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Website or Link URL
                    </label>
                    <input
                      type="url"
                      value={urlValue}
                      onChange={(e) => setUrlValue(e.target.value)}
                      placeholder="https://toolx.helloghana.app"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                {payloadType === "text" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Text Content
                    </label>
                    <textarea
                      rows={3}
                      value={textValue}
                      onChange={(e) => setTextValue(e.target.value)}
                      placeholder="Enter any text, note, or code..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>
                )}

                {payloadType === "wifi" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Network Name (SSID)
                      </label>
                      <input
                        value={wifiSsid}
                        onChange={(e) => setWifiSsid(e.target.value)}
                        placeholder="Campus-WiFi"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Security
                      </label>
                      <select
                        value={wifiAuth}
                        onChange={(e) => setWifiAuth(e.target.value as "WPA" | "WEP" | "nopass")}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-sm focus:outline-none"
                      >
                        <option value="WPA">WPA / WPA2 / WPA3</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">No Password (Open)</option>
                      </select>
                    </div>
                    {wifiAuth !== "nopass" && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Password
                        </label>
                        <input
                          value={wifiPass}
                          onChange={(e) => setWifiPass(e.target.value)}
                          placeholder="Wi-Fi password"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    )}
                    <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={wifiHidden}
                        onChange={(e) => setWifiHidden(e.target.checked)}
                        className="rounded"
                      />
                      <span>Hidden network</span>
                    </label>
                  </div>
                )}

                {payloadType === "vcard" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={vcardName}
                      onChange={(e) => setVcardName(e.target.value)}
                      placeholder="Full name"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={vcardPhone}
                      onChange={(e) => setVcardPhone(e.target.value)}
                      placeholder="Phone (+233...)"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={vcardEmail}
                      onChange={(e) => setVcardEmail(e.target.value)}
                      placeholder="Email address"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={vcardOrg}
                      onChange={(e) => setVcardOrg(e.target.value)}
                      placeholder="Organization / School"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={vcardUrl}
                      onChange={(e) => setVcardUrl(e.target.value)}
                      placeholder="Website (optional)"
                      className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                {payloadType === "whatsapp" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        WhatsApp Number (with country code, e.g. 23324XXXXXXX)
                      </label>
                      <input
                        value={waPhone}
                        onChange={(e) => setWaPhone(e.target.value)}
                        placeholder="233241234567"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Pre-filled Message
                      </label>
                      <input
                        value={waMessage}
                        onChange={(e) => setWaMessage(e.target.value)}
                        placeholder="Hi, I'd like to inquire..."
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {payloadType === "email" && (
                  <div className="space-y-2.5">
                    <input
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder="Recipient email"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={emailSubj}
                      onChange={(e) => setEmailSubj(e.target.value)}
                      placeholder="Subject (optional)"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <textarea
                      rows={2}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      placeholder="Message body (optional)"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>
                )}

                {payloadType === "momo" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={momoName}
                      onChange={(e) => setMomoName(e.target.value)}
                      placeholder="Merchant / Account Name"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={momoNumber}
                      onChange={(e) => setMomoNumber(e.target.value)}
                      placeholder="MoMo Number / Merchant ID"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={momoAmount}
                      onChange={(e) => setMomoAmount(e.target.value)}
                      placeholder="Amount in GHS (optional)"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      value={momoRef}
                      onChange={(e) => setMomoRef(e.target.value)}
                      placeholder="Payment Reference"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              {/* Customization Card */}
              <div className="rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 p-4 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Style &amp; Branding
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setFgColor(p.fg);
                          setBgColor(p.bg);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border border-gray-200/80 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: p.fg }}
                        />
                        <span>{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="block text-xs text-gray-600 dark:text-gray-300">
                    QR Color
                    <input
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="mt-1 block w-full h-9 rounded-lg cursor-pointer bg-transparent"
                    />
                  </label>
                  <label className="block text-xs text-gray-600 dark:text-gray-300">
                    Background
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="mt-1 block w-full h-9 rounded-lg cursor-pointer bg-transparent"
                    />
                  </label>
                  <label className="block text-xs text-gray-600 dark:text-gray-300">
                    Size (PNG)
                    <select
                      value={sizePx}
                      onChange={(e) => setSizePx(Number(e.target.value))}
                      className="mt-1 block w-full h-9 px-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-xs"
                    >
                      <option value={256}>256 × 256</option>
                      <option value={512}>512 × 512</option>
                      <option value={1024}>1024 × 1024</option>
                    </select>
                  </label>
                  <label className="block text-xs text-gray-600 dark:text-gray-300">
                    Error Level
                    <select
                      value={errorLevel}
                      onChange={(e) => setErrorLevel(e.target.value as ErrorLevel)}
                      className="mt-1 block w-full h-9 px-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-xs"
                    >
                      <option value="L">L (7%)</option>
                      <option value="M">M (15%)</option>
                      <option value="Q">Q (25%)</option>
                      <option value="H">H (30%)</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-300 mb-1">
                      Bottom Label / Caption (optional)
                    </label>
                    <input
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="e.g. Scan to visit Toolx"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-300 mb-1">
                      Center Logo Overlay
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLogoOverlay("none")}
                        className={cn(
                          "px-2.5 py-1.5 rounded-lg text-xs border",
                          logoOverlay === "none"
                            ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 border-transparent"
                            : "border-gray-200 dark:border-white/15"
                        )}
                      >
                        None
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogoOverlay("toolx")}
                        className={cn(
                          "px-2.5 py-1.5 rounded-lg text-xs border",
                          logoOverlay === "toolx"
                            ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 border-transparent"
                            : "border-gray-200 dark:border-white/15"
                        )}
                      >
                        Toolx
                      </button>
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border",
                          logoOverlay === "custom"
                            ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 border-transparent"
                            : "border-gray-200 dark:border-white/15"
                        )}
                      >
                        <ImageIcon className="w-3.5 h-3.5" /> Upload
                      </button>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setCustomLogoUrl(reader.result);
                              setLogoOverlay("custom");
                            }
                          };
                          reader.readAsDataURL(file);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-1">
                    <span>Quiet Zone Margin</span>
                    <span>{margin} modules</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    value={margin}
                    onChange={(e) => setMargin(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Right Live Preview + Export */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 p-5 shadow-xs flex flex-col items-center">
                <div className="w-full max-w-[280px] aspect-square rounded-2xl border border-gray-200/70 dark:border-white/10 bg-white flex items-center justify-center p-3 overflow-hidden shadow-inner">
                  {pngDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pngDataUrl}
                      alt="Generated QR Code"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <QrCode className="w-16 h-16 text-gray-300" />
                  )}
                </div>

                <div className="mt-4 w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!pngDataUrl}
                    onClick={() => {
                      if (!pngDataUrl) return;
                      fetch(pngDataUrl)
                        .then((r) => r.blob())
                        .then((b) => downloadBlob(b, `toolx-qr-${Date.now()}.png`));
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] hover:opacity-90 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PNG
                  </button>
                  <button
                    type="button"
                    disabled={!svgMarkup}
                    onClick={() => {
                      if (!svgMarkup) return;
                      downloadBlob(
                        new Blob([svgMarkup], { type: "image/svg+xml" }),
                        `toolx-qr-${Date.now()}.svg`
                      );
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-gray-200 dark:border-white/15 hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" /> Download SVG
                  </button>
                </div>

                <div className="mt-2 w-full flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-white/15 hover:bg-gray-50 dark:hover:bg-white/10"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Copied text" : "Copy payload"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToHistory}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
                  >
                    <span>Save to History</span>
                  </button>
                </div>
              </div>

              {/* Recent Saved QR Codes (User-scoped) */}
              {savedItems.length > 0 && (
                <div className="rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                      Recent Saved QR Codes ({savedItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSavedItems([]);
                        setKV("hg_qr_history", []);
                      }}
                      className="text-[11px] text-gray-400 hover:text-red-500"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {savedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-gray-50 dark:bg-white/5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPayloadType(item.type);
                            if (item.type === "url") setUrlValue(item.payload);
                            if (item.type === "text") setTextValue(item.payload);
                            setFgColor(item.fgColor);
                            setBgColor(item.bgColor);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="font-medium truncate text-gray-800 dark:text-gray-100">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">
                            {item.payload}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = savedItems.filter((x) => x.id !== item.id);
                            setSavedItems(next);
                            setKV("hg_qr_history", next);
                          }}
                          aria-label="Delete saved QR"
                          className="p-1 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: BATCH QR GENERATOR */}
        {workspaceMode === "batch" && (
          <div className="rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Batch QR Code Generator (up to 50)
                </h2>
                <p className="text-xs text-gray-500">
                  Enter one item per line using <code className="px-1 py-0.5 rounded bg-gray-100 dark:bg-white/10">Label, URL or Text</code>.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={batchGenerating}
                  onClick={handleGenerateBatch}
                  className="px-4 py-2 rounded-full text-xs font-semibold bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] hover:opacity-90"
                >
                  {batchGenerating ? "Generating..." : "Generate Batch"}
                </button>
                {batchPreviews.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDownloadBatchZip}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
                  >
                    <FileArchive className="w-3.5 h-3.5" />
                    <span>Download All (.ZIP)</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              rows={5}
              value={batchInput}
              onChange={(e) => setBatchInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs font-mono focus:outline-none focus:border-blue-500"
            />

            {batchPreviews.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
                {batchPreviews.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded-xl border border-gray-200/80 dark:border-white/10 p-3 bg-white dark:bg-[#252628] flex flex-col items-center text-center gap-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.dataUrl} alt={item.label} className="w-28 h-28 object-contain" />
                    <div className="text-xs font-semibold truncate w-full">{item.label}</div>
                    <div className="text-[10px] text-gray-500 truncate w-full">{item.payload}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODE 3: QR SCANNER / DECODER */}
        {workspaceMode === "scan" && (
          <div className="rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 p-6 shadow-xs space-y-4">
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-8 text-center gap-3">
              <ScanLine className="w-10 h-10 text-purple-500" />
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Scan or Decode a QR Code Image
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Upload a PNG, JPG, or screenshot containing a QR code.
                </p>
              </div>
              <input
                ref={scanInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleScanFile(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => scanInputRef.current?.click()}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a]"
              >
                Choose QR Image
              </button>
            </div>

            {scanPreview && (
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scanPreview}
                  alt="Uploaded QR"
                  className="w-24 h-24 rounded-lg object-contain bg-white border border-gray-200"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  {scanResult ? (
                    <>
                      <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Decoded QR Payload:
                      </div>
                      <div className="p-2.5 rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-xs break-all">
                        {scanResult}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(scanResult)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                        >
                          Copy Result
                        </button>
                        {/^https?:\/\//i.test(scanResult) && (
                          <a
                            href={scanResult}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#fde293] text-gray-900"
                          >
                            Open Link
                          </a>
                        )}
                      </div>
                    </>
                  ) : scanError ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">{scanError}</p>
                  ) : (
                    <p className="text-xs text-gray-500">Scanning image...</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
