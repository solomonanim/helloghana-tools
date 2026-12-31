"use client";

import React, { useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Layout,
  Monitor,
  Palette,
  Plug,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
  Wand2,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { cn, downloadBlob } from "@/lib/utils";
import {
  BLOCK_LABELS,
  SITE_THEMES,
  SITE_TYPES,
  encodeSitePayload,
  exportPageToHtml,
  generateLocalSite,
  type SiteBlock,
  type SiteBlockType,
  type SitePage,
  type SitePost,
  type SiteProject,
} from "@/lib/siteBuilder";
import { SiteRenderer } from "@/components/site/SiteRenderer";

type AdminSection = "ai" | "pages" | "blocks" | "posts" | "appearance" | "plugins";

const INITIAL_SITE = generateLocalSite({
  prompt: "A modern digital agency and campus tech hub in Accra helping businesses and students launch faster.",
  brandName: "HelloGhana Web Studio",
  siteType: "Business & Agency",
  primaryColor: "#2563eb",
});

export default function SiteBuilderTool(_props: ToolWorkspaceProps) {
  const [sites, setSites] = useState<SiteProject[]>([INITIAL_SITE]);
  const [activeSiteId, setActiveSiteId] = useState<string>(INITIAL_SITE.id);
  const [activePageId, setActivePageId] = useState<string>(INITIAL_SITE.pages[0].id);
  const [section, setSection] = useState<AdminSection>("ai");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [mobilePane, setMobilePane] = useState<"editor" | "preview">("editor");

  // AI Generator state
  const [brandInput, setBrandInput] = useState("Accra Tech Academy");
  const [siteTypeInput, setSiteTypeInput] = useState("School & Campus");
  const [colorInput, setColorInput] = useState("#2563eb");
  const [promptInput, setPromptInput] = useState(
    "Build a modern website for a coding & WASSCE STEM academy in East Legon, Accra with courses, GH₵ pricing, blog updates, and WhatsApp contact."
  );
  const [generating, setGenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    getKV<SiteProject[]>("hg_sites_v1", [INITIAL_SITE]).then((saved) => {
      if (Array.isArray(saved) && saved.length > 0) {
        setSites(saved);
        setActiveSiteId(saved[0].id);
        setActivePageId(saved[0].pages[0]?.id || "home");
      }
    });
  }, []);

  const persistSites = (next: SiteProject[]) => {
    setSites(next);
    setKV("hg_sites_v1", next);
  };

  const activeSite = useMemo(
    () => sites.find((s) => s.id === activeSiteId) || sites[0],
    [sites, activeSiteId]
  );

  const activePage = useMemo(
    () => activeSite?.pages.find((p) => p.id === activePageId) || activeSite?.pages[0],
    [activeSite, activePageId]
  );

  const updateSite = (patch: Partial<SiteProject>) => {
    if (!activeSite) return;
    persistSites(
      sites.map((s) => (s.id === activeSite.id ? { ...s, ...patch, updatedAt: Date.now() } : s))
    );
  };

  const handleGenerateAiSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      let generated: SiteProject | null = null;
      try {
        const res = await fetch("/api/generate-site", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: promptInput,
            brandName: brandInput,
            siteType: siteTypeInput,
            primaryColor: colorInput,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.site && Array.isArray(data.site.pages)) {
            const base = generateLocalSite({
              prompt: promptInput,
              brandName: brandInput,
              siteType: siteTypeInput,
              primaryColor: colorInput,
            });
            generated = {
              ...base,
              siteTitle: data.site.siteTitle || brandInput,
              tagline: data.site.tagline || base.tagline,
              pages: data.site.pages,
              posts: Array.isArray(data.site.posts)
                ? data.site.posts.map((p: Partial<SitePost>, i: number) => ({
                    id: p.id || `post-${i}-${Date.now()}`,
                    title: p.title || "Untitled Post",
                    category: p.category || "News",
                    excerpt: p.excerpt || "",
                    content: p.content || "",
                    author: p.author || brandInput,
                    publishedAt: new Date().toISOString().slice(0, 10),
                    status: "published" as const,
                  }))
                : base.posts,
            };
          }
        }
      } catch {
        // use local fallback below
      }

      if (!generated) {
        generated = generateLocalSite({
          prompt: promptInput,
          brandName: brandInput,
          siteType: siteTypeInput,
          primaryColor: colorInput,
        });
      }

      const next = [generated, ...sites];
      persistSites(next);
      setActiveSiteId(generated.id);
      setActivePageId(generated.pages[0]?.id || "home");
      setSection("blocks");
    } finally {
      setGenerating(false);
    }
  };

  const handleAddPage = () => {
    if (!activeSite) return;
    const n = activeSite.pages.length + 1;
    const newPage: SitePage = {
      id: `page-${Date.now()}`,
      title: `Page ${n}`,
      slug: `page-${n}`,
      blocks: [
        {
          id: `b-${Date.now()}`,
          type: "about",
          heading: `New Page ${n}`,
          body: "Edit this section in the Blocks tab to customize your content.",
        },
      ],
    };
    updateSite({ pages: [...activeSite.pages, newPage] });
    setActivePageId(newPage.id);
  };

  const handleAddBlock = (type: SiteBlockType) => {
    if (!activeSite || !activePage) return;
    const newBlock: SiteBlock = {
      id: `blk-${Date.now()}`,
      type,
      heading: BLOCK_LABELS[type],
      subheading: "Add a compelling subtitle here.",
      body: "Write your section content here.",
      ctaText: "Get Started",
      items:
        type === "features"
          ? [
              { title: "Feature 1", description: "Describe this benefit." },
              { title: "Feature 2", description: "Describe this benefit." },
              { title: "Feature 3", description: "Describe this benefit." },
            ]
          : type === "pricing"
          ? [
              { name: "Basic", price: "GH₵ 200", features: ["Core access", "Email support"] },
              { name: "Pro", price: "GH₵ 500", features: ["Full access", "Priority WhatsApp"] },
            ]
          : type === "faq"
          ? [{ q: "How do I get started?", a: "Click Get Started or message us on WhatsApp." }]
          : type === "testimonials"
          ? [{ quote: "Outstanding service!", author: "Ama Serwaa", role: "Client" }]
          : undefined,
      email: type === "contact" ? "hello@example.com" : undefined,
      phone: type === "contact" ? "+233 24 000 0000" : undefined,
      address: type === "contact" ? "Accra, Ghana" : undefined,
    };

    updateSite({
      pages: activeSite.pages.map((p) =>
        p.id === activePage.id ? { ...p, blocks: [...p.blocks, newBlock] } : p
      ),
    });
  };

  const handleUpdateBlock = (blockId: string, patch: Partial<SiteBlock>) => {
    if (!activeSite || !activePage) return;
    updateSite({
      pages: activeSite.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, blocks: p.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)) }
          : p
      ),
    });
  };

  const handleMoveBlock = (idx: number, dir: -1 | 1) => {
    if (!activeSite || !activePage) return;
    const nextBlocks = [...activePage.blocks];
    const target = idx + dir;
    if (target < 0 || target >= nextBlocks.length) return;
    [nextBlocks[idx], nextBlocks[target]] = [nextBlocks[target], nextBlocks[idx]];
    updateSite({
      pages: activeSite.pages.map((p) =>
        p.id === activePage.id ? { ...p, blocks: nextBlocks } : p
      ),
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    if (!activeSite || !activePage) return;
    updateSite({
      pages: activeSite.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, blocks: p.blocks.filter((b) => b.id !== blockId) }
          : p
      ),
    });
  };

  const handleAddPost = () => {
    if (!activeSite) return;
    const newPost: SitePost = {
      id: `post-${Date.now()}`,
      title: "New Blog Post",
      category: "Updates",
      excerpt: "Short summary of your article...",
      content: "Full article content goes here.",
      author: activeSite.siteTitle,
      publishedAt: new Date().toISOString().slice(0, 10),
      status: "published",
    };
    updateSite({ posts: [newPost, ...activeSite.posts] });
  };

  const buildLiveSiteUrl = () => {
    if (!activeSite || typeof window === "undefined") return "/site/demo";
    const token = encodeSitePayload(activeSite);
    return `${window.location.origin}/site/${encodeURIComponent(activeSite.id)}?d=${encodeURIComponent(
      token
    )}`;
  };

  const handleCopySiteLink = () => {
    const url = buildLiveSiteUrl();
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleExportHtml = () => {
    if (!activeSite || !activePage) return;
    const html = exportPageToHtml(activeSite, activePage, false);
    downloadBlob(
      new Blob([html], { type: "text/html;charset=utf-8" }),
      `${activeSite.siteTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${activePage.slug}.html`
    );
  };

  const handleExportZip = async () => {
    if (!activeSite) return;
    const zip = new JSZip();
    for (const p of activeSite.pages) {
      zip.file(`${p.slug}.html`, exportPageToHtml(activeSite, p, true));
    }
    zip.file(
      "README.txt",
      `${activeSite.siteTitle}\nGenerated by SitePress AI (Hello Ghana Tools).\nUpload these HTML files to Vercel, Netlify, GitHub Pages, or cPanel.`
    );
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${activeSite.siteTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-site.zip`);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {/* Top WordPress-Style Action Bar */}
      <header className="min-h-14 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm truncate">SitePress AI</span>
              <select
                value={activeSite?.id}
                onChange={(e) => {
                  const s = sites.find((x) => x.id === e.target.value);
                  if (s) {
                    setActiveSiteId(s.id);
                    setActivePageId(s.pages[0]?.id || "home");
                  }
                }}
                className="text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2 py-1 max-w-[180px]"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.siteTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div className="hidden md:flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
          {(
            [
              { id: "desktop", icon: Monitor, label: "Desktop" },
              { id: "tablet", icon: Tablet, label: "Tablet" },
              { id: "mobile", icon: Smartphone, label: "Mobile" },
            ] as const
          ).map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewport(v.id)}
                title={v.label}
                className={cn(
                  "p-1.5 rounded-md cursor-pointer",
                  viewport === v.id
                    ? "bg-white dark:bg-gray-900 shadow-sm text-blue-600"
                    : "text-gray-500"
                )}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        {/* Publish & Export Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopySiteLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedLink ? "Copied!" : "Share Link"}</span>
          </button>
          <a
            href={buildLiveSiteUrl()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </a>
          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            HTML
          </button>
          <button
            type="button"
            onClick={handleExportZip}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export ZIP
          </button>
        </div>
      </header>

      {/* Mobile Edit / Preview Switcher */}
      <div className="lg:hidden flex items-center gap-1 p-2 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane("editor")}
          className={cn(
            "flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer",
            mobilePane === "editor"
              ? "bg-blue-600 text-white"
              : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
          )}
        >
          Editor &amp; AI
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("preview")}
          className={cn(
            "flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer",
            mobilePane === "preview"
              ? "bg-blue-600 text-white"
              : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
          )}
        >
          Live Preview
        </button>
      </div>

      {/* Main Split Workspace: WP Admin Left + Live Canvas Right */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* WordPress-style Left Admin Navigation */}
        <aside
          className={cn(
            "lg:w-48 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-800 bg-slate-900 text-slate-200 flex lg:flex-col p-2 gap-1 shrink-0 overflow-x-auto",
            mobilePane === "preview" ? "hidden lg:flex" : "flex"
          )}
        >
          {(
            [
              { id: "ai", icon: Wand2, label: "AI Site Wizard" },
              { id: "pages", icon: Layout, label: "Pages" },
              { id: "blocks", icon: Layers, label: "Blocks" },
              { id: "posts", icon: FileText, label: "Posts (CMS)" },
              { id: "appearance", icon: Palette, label: "Appearance" },
              { id: "plugins", icon: Plug, label: "Plugins" },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0",
                  section === item.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Middle Inspector / Editor Panel */}
        <div
          className={cn(
            "w-full lg:w-96 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-y-auto overscroll-contain p-4 space-y-4 flex-1 lg:flex-none min-h-0",
            mobilePane === "preview" ? "hidden lg:block" : "block"
          )}
        >
          {/* 1. AI SITE WIZARD */}
          {section === "ai" && (
            <form onSubmit={handleGenerateAiSite} className="space-y-4">
              <div>
                <h2 className="font-bold text-sm flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4 text-blue-600" />
                  AI WordPress Site Generator
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Describe your business, school, shop, or blog and generate a full multi-page
                  website in seconds.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brand / Site Name</label>
                <input
                  type="text"
                  required
                  value={brandInput}
                  onChange={(e) => setBrandInput(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">Site Category</label>
                  <select
                    value={siteTypeInput}
                    onChange={(e) => setSiteTypeInput(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-2 text-xs"
                  >
                    {SITE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Brand Color</label>
                  <input
                    type="color"
                    value={colorInput}
                    onChange={(e) => setColorInput(e.target.value)}
                    className="w-full h-9 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent p-1 cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Describe Your Website</label>
                <textarea
                  rows={4}
                  required
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={generating}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                {generating ? "Generating Site..." : "Generate Full Site with AI"}
              </button>
            </form>
          )}

          {/* 2. PAGES */}
          {section === "pages" && activeSite && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">Site Pages ({activeSite.pages.length})</h2>
                <button
                  type="button"
                  onClick={handleAddPage}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Page
                </button>
              </div>
              {activeSite.pages.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePageId(p.id)}
                  className={cn(
                    "rounded-xl border p-3 cursor-pointer space-y-2",
                    activePage?.id === p.id
                      ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                      : "border-gray-200 dark:border-gray-800"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={p.title}
                      onChange={(e) =>
                        updateSite({
                          pages: activeSite.pages.map((pg) =>
                            pg.id === p.id ? { ...pg, title: e.target.value } : pg
                          ),
                        })
                      }
                      className="font-semibold text-xs bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none"
                    />
                    {activeSite.pages.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextPages = activeSite.pages.filter((pg) => pg.id !== p.id);
                          updateSite({ pages: nextPages });
                          if (activePageId === p.id) setActivePageId(nextPages[0].id);
                        }}
                        className="text-gray-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    /{p.slug}.html · {p.blocks.length} blocks
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 3. GUTENBERG-STYLE BLOCKS */}
          {section === "blocks" && activePage && (
            <div className="space-y-4">
              <div>
                <h2 className="font-bold text-sm">Blocks on &ldquo;{activePage.title}&rdquo;</h2>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(Object.keys(BLOCK_LABELS) as SiteBlockType[]).map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => handleAddBlock(bt)}
                      className="px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium cursor-pointer"
                    >
                      + {BLOCK_LABELS[bt]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {activePage.blocks.map((blk, idx) => (
                  <div
                    key={blk.id}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-blue-600 uppercase">
                        {BLOCK_LABELS[blk.type]}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveBlock(idx, -1)}
                          className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveBlock(idx, 1)}
                          className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBlock(blk.id)}
                          className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {blk.heading !== undefined && (
                      <input
                        type="text"
                        value={blk.heading}
                        onChange={(e) => handleUpdateBlock(blk.id, { heading: e.target.value })}
                        placeholder="Heading"
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1.5 text-xs font-semibold"
                      />
                    )}
                    {blk.subheading !== undefined && (
                      <textarea
                        rows={2}
                        value={blk.subheading}
                        onChange={(e) => handleUpdateBlock(blk.id, { subheading: e.target.value })}
                        placeholder="Subheading"
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1.5 text-xs"
                      />
                    )}
                    {blk.body !== undefined && (
                      <textarea
                        rows={3}
                        value={blk.body}
                        onChange={(e) => handleUpdateBlock(blk.id, { body: e.target.value })}
                        placeholder="Body text"
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1.5 text-xs"
                      />
                    )}
                    {blk.type === "contact" && (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={blk.email || ""}
                          onChange={(e) => handleUpdateBlock(blk.id, { email: e.target.value })}
                          placeholder="Email"
                          className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1 text-xs"
                        />
                        <input
                          type="text"
                          value={blk.phone || ""}
                          onChange={(e) => handleUpdateBlock(blk.id, { phone: e.target.value })}
                          placeholder="Phone"
                          className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1 text-xs"
                        />
                        <input
                          type="text"
                          value={blk.address || ""}
                          onChange={(e) => handleUpdateBlock(blk.id, { address: e.target.value })}
                          placeholder="Address"
                          className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1 text-xs"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. POSTS (CMS) */}
          {section === "posts" && activeSite && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">Blog Posts ({activeSite.posts.length})</h2>
                <button
                  type="button"
                  onClick={handleAddPost}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Post
                </button>
              </div>
              {activeSite.posts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={post.status}
                      onChange={(e) =>
                        updateSite({
                          posts: activeSite.posts.map((p) =>
                            p.id === post.id
                              ? { ...p, status: e.target.value as "published" | "draft" }
                              : p
                          ),
                        })
                      }
                      className="text-[11px] rounded border border-gray-200 dark:border-gray-700 bg-transparent px-1.5 py-0.5"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateSite({
                          posts: activeSite.posts.filter((p) => p.id !== post.id),
                        })
                      }
                      className="text-gray-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={post.title}
                    onChange={(e) =>
                      updateSite({
                        posts: activeSite.posts.map((p) =>
                          p.id === post.id ? { ...p, title: e.target.value } : p
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1 text-xs font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={post.excerpt}
                    onChange={(e) =>
                      updateSite({
                        posts: activeSite.posts.map((p) =>
                          p.id === post.id ? { ...p, excerpt: e.target.value } : p
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-2.5 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {/* 5. APPEARANCE */}
          {section === "appearance" && activeSite && (
            <div className="space-y-4">
              <h2 className="font-bold text-sm">Theme &amp; Typography</h2>
              <div className="space-y-2">
                {SITE_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSite({ themeId: t.id, primaryColor: t.accent })}
                    className={cn(
                      "w-full text-left p-3 rounded-xl border flex items-center justify-between cursor-pointer",
                      activeSite.themeId === t.id
                        ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                        : "border-gray-200 dark:border-gray-800"
                    )}
                  >
                    <span className="text-xs font-semibold">{t.name}</span>
                    <div className="flex items-center gap-1">
                      <span
                        className="w-4 h-4 rounded-full border border-gray-300"
                        style={{ backgroundColor: t.bg }}
                      />
                      <span
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: t.accent }}
                      />
                    </div>
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Site Title</label>
                <input
                  type="text"
                  value={activeSite.siteTitle}
                  onChange={(e) => updateSite({ siteTitle: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tagline</label>
                <input
                  type="text"
                  value={activeSite.tagline}
                  onChange={(e) => updateSite({ tagline: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Font Family</label>
                <select
                  value={activeSite.fontStyle}
                  onChange={(e) =>
                    updateSite({ fontStyle: e.target.value as "sans" | "serif" | "mono" })
                  }
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                >
                  <option value="sans">Modern Sans-Serif</option>
                  <option value="serif">Editorial Serif</option>
                  <option value="mono">Developer Monospace</option>
                </select>
              </div>
            </div>
          )}

          {/* 6. PLUGINS */}
          {section === "plugins" && activeSite && (
            <div className="space-y-4">
              <h2 className="font-bold text-sm">Built-in WordPress Plugins</h2>
              {[
                {
                  key: "whatsappWidget" as const,
                  title: "WhatsApp Floating Chat",
                  desc: "Adds a floating WhatsApp button to every page.",
                },
                {
                  key: "momoBadge" as const,
                  title: "MTN MoMo & Card Badge",
                  desc: "Displays Ghana Mobile Money acceptance on pricing cards.",
                },
                {
                  key: "newsletterBar" as const,
                  title: "Newsletter Signup Bar",
                  desc: "Adds an email subscription form above the footer.",
                },
              ].map((pl) => (
                <label
                  key={pl.key}
                  className="flex items-start gap-2.5 p-3 rounded-xl border border-gray-200 dark:border-gray-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={activeSite.plugins[pl.key]}
                    onChange={(e) =>
                      updateSite({
                        plugins: { ...activeSite.plugins, [pl.key]: e.target.checked },
                      })
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-xs font-semibold">{pl.title}</div>
                    <div className="text-[11px] text-gray-500">{pl.desc}</div>
                  </div>
                </label>
              ))}
              {activeSite.plugins.whatsappWidget && (
                <div>
                  <label className="block text-xs font-semibold mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={activeSite.plugins.whatsappNumber}
                    onChange={(e) =>
                      updateSite({
                        plugins: { ...activeSite.plugins, whatsappNumber: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Responsive Preview Canvas */}
        <div
          className={cn(
            "flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6 flex justify-center bg-gray-100 dark:bg-gray-950",
            mobilePane === "editor" ? "hidden lg:flex" : "flex"
          )}
        >
          <div
            className={cn(
              "bg-white rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-y-auto overscroll-contain transition-all duration-200 w-full min-h-full",
              viewport === "desktop"
                ? "w-full"
                : viewport === "tablet"
                ? "lg:w-[768px] max-w-full"
                : "lg:w-[390px] max-w-full"
            )}
          >
            {activeSite && (
              <SiteRenderer
                site={activeSite}
                activePageId={activePage?.id}
                onSelectPage={setActivePageId}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
