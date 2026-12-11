"use client";

import React, { useRef, useState } from "react";
import { Upload, Scissors, Volume2, Play, Pause, Download } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

function encodeWav(buffer: AudioBuffer, startSec: number, endSec: number): Blob {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.floor(startSec * sampleRate);
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const length = Math.max(1, endSample - startSample);
  const numChannels = buffer.numberOfChannels;
  const dataSize = length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[startSample + i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export default function MediaTrimmerTool({ onSaveProject }: ToolWorkspaceProps) {
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [isVideo, setIsVideo] = useState(false);
  const [duration, setDuration] = useState(30);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(15);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("Upload an MP3, WAV, M4A, or MP4 lecture recording to trim or extract audio.");

  const mediaRef = useRef<HTMLMediaElement | null>(null);

  const handleSelectFile = (file: File) => {
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
    setMediaFile(file);
    setIsVideo(file.type.startsWith("video/"));
    setStatus(`Loaded "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB)`);
  };

  const handleLoadedMetadata = () => {
    const el = mediaRef.current;
    if (el && Number.isFinite(el.duration)) {
      const d = Math.floor(el.duration);
      setDuration(d);
      setStartSec(0);
      setEndSec(d);
    }
  };

  const togglePreview = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.currentTime = startSec;
      el.play();
      setPlaying(true);
    }
  };

  const exportTrimmedAudio = async () => {
    if (!mediaFile) return;
    setStatus("Decoding & trimming audio track in-browser...");
    try {
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(await mediaFile.arrayBuffer());
      const wavBlob = encodeWav(decoded, startSec, endSec);
      const outName = `${mediaFile.name.replace(/\.[^.]+$/, "")}_trimmed.wav`;
      downloadBlob(wavBlob, outName);
      setStatus(`Exported trimmed audio "${outName}" (${(endSec - startSec).toFixed(1)}s).`);
      onSaveProject?.(outName, `Trimmed ${startSec}s–${endSec}s audio`);
      ctx.close();
    } catch {
      setStatus("Could not decode audio track from this container. For exotic codecs, enable ffmpeg.wasm.");
    }
  };

  return (
    <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Lecture Audio / Video Trimmer &amp; Extractor</h2>
          <p className="text-xs text-gray-500">Client-side Web Audio trimmer · Ready for ffmpeg.wasm transcoding</p>
        </div>
        <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
          100% Local Processing
        </span>
      </div>

      <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-8 cursor-pointer hover:border-blue-400">
        <Upload className="w-7 h-7 text-gray-400 mb-2" />
        <span className="text-sm font-medium">Upload Audio (MP3, WAV, M4A) or Video (MP4, WebM)</span>
        <input
          type="file"
          accept="audio/*,video/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleSelectFile(e.target.files[0])}
        />
      </label>

      {mediaUrl && (
        <div className="space-y-4">
          {isVideo ? (
            <video
              ref={mediaRef as React.RefObject<HTMLVideoElement>}
              src={mediaUrl}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={() => {
                if (mediaRef.current && mediaRef.current.currentTime >= endSec) {
                  mediaRef.current.pause();
                  setPlaying(false);
                }
              }}
              controls
              className="w-full max-h-[300px] rounded-xl bg-black"
            />
          ) : (
            <audio
              ref={mediaRef as React.RefObject<HTMLAudioElement>}
              src={mediaUrl}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={() => {
                if (mediaRef.current && mediaRef.current.currentTime >= endSec) {
                  mediaRef.current.pause();
                  setPlaying(false);
                }
              }}
              controls
              className="w-full"
            />
          )}

          {/* Trim Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 dark:bg-white/5">
            <div>
              <label className="flex justify-between text-xs font-medium mb-1">
                <span>Start Time</span>
                <span className="font-mono">{startSec}s</span>
              </label>
              <input
                type="range"
                min={0}
                max={Math.max(1, endSec - 1)}
                value={startSec}
                onChange={(e) => setStartSec(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-xs font-medium mb-1">
                <span>End Time</span>
                <span className="font-mono">{endSec}s</span>
              </label>
              <input
                type="range"
                min={startSec + 1}
                max={Math.max(2, duration)}
                value={endSec}
                onChange={(e) => setEndSec(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={togglePreview}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? "Pause Trim Preview" : "Preview Trimmed Segment"}</span>
            </button>
            <button
              onClick={exportTrimmedAudio}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Scissors className="w-3.5 h-3.5" />
              <Volume2 className="w-3.5 h-3.5" />
              <span>Export Trimmed Audio (.WAV)</span>
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-500">{status}</p>
    </div>
  );
}
