"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Mic, Monitor, Pause, Play, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type RecordMode = "screen" | "webcam" | "voiceover";

interface RecorderModalProps {
  open: boolean;
  onClose: () => void;
  onSaveRecording: (file: File) => void;
}

export function RecorderModal({ open, onClose, onSaveRecording }: RecorderModalProps) {
  const [mode, setMode] = useState<RecordMode>("screen");
  const [status, setStatus] = useState<"idle" | "countdown" | "recording" | "paused">("idle");
  const [countdown, setCountdown] = useState(3);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [includeMic, setIncludeMic] = useState(true);

  const previewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (status !== "recording") return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [status]);

  useEffect(() => {
    if (!open) {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      setStatus("idle");
      setElapsedSec(0);
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const startCapture = async () => {
    setError(null);
    try {
      let stream: MediaStream;
      if (mode === "screen") {
        const display = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        if (includeMic) {
          try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream = new MediaStream([...display.getTracks(), ...mic.getAudioTracks()]);
          } catch {
            stream = display;
          }
        } else {
          stream = display;
        }
      } else if (mode === "webcam") {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: includeMic,
        });
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      streamRef.current = stream;
      if (previewRef.current && mode !== "voiceover") {
        previewRef.current.srcObject = stream;
        previewRef.current.play().catch(() => {});
      }

      // 3-second countdown
      setStatus("countdown");
      for (let c = 3; c >= 1; c--) {
        setCountdown(c);
        await new Promise((r) => setTimeout(r, 700));
      }

      chunksRef.current = [];
      const mimeType =
        mode === "voiceover"
          ? MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "audio/ogg"
          : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
            ? "video/webm;codecs=vp9"
            : "video/webm";

      const rec = new MediaRecorder(stream, { mimeType });
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = mode === "voiceover" ? "webm" : "webm";
        const prefix = mode === "voiceover" ? "Voiceover" : mode === "webcam" ? "Camera" : "Screen";
        const file = new File([blob], `${prefix}_${new Date().toISOString().slice(11, 19).replace(/:/g, "-")}.${ext}`, {
          type: mimeType,
        });
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        setStatus("idle");
        setElapsedSec(0);
        onSaveRecording(file);
        onClose();
      };

      recorderRef.current = rec;
      rec.start(250);
      setElapsedSec(0);
      setStatus("recording");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Permission denied or recording device unavailable."
      );
      setStatus("idle");
    }
  };

  const pauseOrResume = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === "recording") {
      rec.pause();
      setStatus("paused");
    } else if (rec.state === "paused") {
      rec.resume();
      setStatus("recording");
    }
  };

  const stopCapture = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 shadow-2xl p-5 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Recording Studio</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "screen", label: "Screen", icon: Monitor },
              { id: "webcam", label: "Camera", icon: Camera },
              { id: "voiceover", label: "Voiceover", icon: Mic },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={status !== "idle"}
              onClick={() => setMode(m.id)}
              className={cn(
                "py-2.5 rounded-xl border flex flex-col items-center gap-1 font-medium transition-colors",
                mode === m.id
                  ? "bg-purple-50 dark:bg-purple-900/30 border-purple-500 text-purple-700 dark:text-purple-200"
                  : "border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5"
              )}
            >
              <m.icon className="w-4 h-4" />
              {m.label}
            </button>
          ))}
        </div>

        <div className="relative aspect-video rounded-xl bg-black overflow-hidden flex items-center justify-center">
          {mode !== "voiceover" ? (
            <video ref={previewRef} muted playsInline className="w-full h-full object-contain" />
          ) : (
            <div className="text-center text-white/80 space-y-2">
              <Mic className={cn("w-10 h-10 mx-auto", status === "recording" && "text-red-500 animate-pulse")} />
              <div className="text-xs">Microphone Voiceover Ready</div>
            </div>
          )}
          {status === "countdown" && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-5xl font-bold text-white">
              {countdown}
            </div>
          )}
          {(status === "recording" || status === "paused") && (
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-red-600 text-white font-mono text-[11px] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, "0")}
            </div>
          )}
        </div>

        {mode !== "voiceover" && (
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeMic}
              disabled={status !== "idle"}
              onChange={(e) => setIncludeMic(e.target.checked)}
            />
            <span>Include microphone audio</span>
          </label>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          {status === "idle" ? (
            <button
              type="button"
              onClick={startCapture}
              className="px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              Start Recording
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={pauseOrResume}
                className="px-4 py-2 rounded-full bg-gray-100 dark:bg-white/10 font-semibold inline-flex items-center gap-1.5"
              >
                {status === "paused" ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {status === "paused" ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={stopCapture}
                className="px-5 py-2 rounded-full bg-black text-white font-semibold inline-flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" />
                Stop &amp; Add to Timeline
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
