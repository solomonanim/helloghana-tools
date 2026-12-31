"use client";

import React, { useState } from "react";
import { MessageCircle, Check, Mail, MapPin, Phone } from "lucide-react";
import { SITE_THEMES, type SiteProject } from "@/lib/siteBuilder";
import { cn } from "@/lib/utils";

interface SiteRendererProps {
  site: SiteProject;
  activePageId?: string;
  onSelectPage?: (pageId: string) => void;
}

export function SiteRenderer({ site, activePageId, onSelectPage }: SiteRendererProps) {
  const [internalPageId, setInternalPageId] = useState(site.pages[0]?.id || "home");
  const currentId = activePageId || internalPageId;
  const currentPage = site.pages.find((p) => p.id === currentId) || site.pages[0];

  const theme = SITE_THEMES.find((t) => t.id === site.themeId) || SITE_THEMES[0];
  const primary = site.primaryColor || theme.accent;
  const isDark = site.themeId === "ghana-gold";

  const handleNav = (pageId: string) => {
    if (onSelectPage) onSelectPage(pageId);
    else setInternalPageId(pageId);
  };

  const fontClass =
    site.fontStyle === "serif"
      ? "font-serif"
      : site.fontStyle === "mono"
      ? "font-mono"
      : "font-sans";

  const publishedPosts = site.posts.filter((p) => p.status === "published");

  return (
    <div
      className={cn("min-h-full flex flex-col relative", fontClass)}
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      {/* Site Navbar */}
      <header
        className={cn(
          "px-6 py-4 border-b flex flex-wrap items-center justify-between gap-4 sticky top-0 z-10 backdrop-blur-md",
          isDark ? "border-slate-800 bg-slate-900/90" : "border-slate-200 bg-white/90"
        )}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: primary }}
          >
            {site.siteTitle.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="font-bold text-sm leading-tight">{site.siteTitle}</div>
            <div className="text-[11px] opacity-65">{site.tagline}</div>
          </div>
        </div>

        <nav className="flex items-center gap-4 flex-wrap">
          {site.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleNav(p.id)}
              className={cn(
                "text-xs font-semibold transition-opacity cursor-pointer",
                p.id === currentPage?.id ? "opacity-100 underline underline-offset-4" : "opacity-70 hover:opacity-100"
              )}
              style={p.id === currentPage?.id ? { color: primary } : undefined}
            >
              {p.title}
            </button>
          ))}
        </nav>
      </header>

      {/* Page Blocks */}
      <main className="flex-1">
        {currentPage?.blocks.map((block) => {
          if (block.type === "hero") {
            return (
              <section key={block.id} className="px-6 py-16 sm:py-20 text-center max-w-4xl mx-auto">
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                  {block.heading}
                </h1>
                {block.subheading && (
                  <p className="mt-4 text-base sm:text-lg opacity-80 max-w-2xl mx-auto">
                    {block.subheading}
                  </p>
                )}
                <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
                  {block.ctaText && (
                    <button
                      type="button"
                      onClick={() => {
                        const contactPage = site.pages.find((p) => p.slug === "contact");
                        if (contactPage) handleNav(contactPage.id);
                      }}
                      className="px-6 py-3 rounded-xl text-white font-semibold text-sm shadow-sm cursor-pointer"
                      style={{ backgroundColor: primary }}
                    >
                      {block.ctaText}
                    </button>
                  )}
                  {block.secondaryCta && (
                    <button
                      type="button"
                      onClick={() => {
                        const aboutPage = site.pages.find((p) => p.slug === "about");
                        if (aboutPage) handleNav(aboutPage.id);
                      }}
                      className={cn(
                        "px-6 py-3 rounded-xl font-semibold text-sm border cursor-pointer",
                        isDark ? "border-slate-700 hover:bg-slate-800" : "border-slate-300 hover:bg-slate-50"
                      )}
                    >
                      {block.secondaryCta}
                    </button>
                  )}
                </div>
              </section>
            );
          }

          if (block.type === "features") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-5xl mx-auto">
                {block.heading && (
                  <h2 className="text-2xl font-bold text-center mb-8">{block.heading}</h2>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {(block.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "rounded-2xl border p-6 space-y-2",
                        isDark ? "border-slate-800 bg-slate-800/40" : "border-slate-200 bg-white/70"
                      )}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                        style={{ backgroundColor: primary }}
                      >
                        {idx + 1}
                      </div>
                      <h3 className="font-bold text-base">{item.title}</h3>
                      <p className="text-sm opacity-75 leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (block.type === "pricing") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-5xl mx-auto">
                {block.heading && (
                  <h2 className="text-2xl font-bold text-center mb-8">{block.heading}</h2>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {(block.items || []).map((plan, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "rounded-2xl border p-6 flex flex-col justify-between",
                        isDark ? "border-slate-800 bg-slate-800/40" : "border-slate-200 bg-white"
                      )}
                    >
                      <div>
                        <div className="font-bold text-sm">{plan.name}</div>
                        <div className="text-3xl font-extrabold mt-2" style={{ color: primary }}>
                          {plan.price}
                        </div>
                        <ul className="mt-4 space-y-2 text-xs opacity-85">
                          {(plan.features || []).map((f, fIdx) => (
                            <li key={fIdx} className="flex items-center gap-2">
                              <Check className="w-3.5 h-3.5 shrink-0" style={{ color: primary }} />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {site.plugins.momoBadge && (
                        <div className="mt-5 pt-3 border-t border-current/10 text-[11px] opacity-70">
                          Accepts MTN MoMo &amp; Card
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (block.type === "testimonials") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-4xl mx-auto">
                {block.heading && (
                  <h2 className="text-2xl font-bold text-center mb-8">{block.heading}</h2>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {(block.items || []).map((t, idx) => (
                    <blockquote
                      key={idx}
                      className={cn(
                        "rounded-2xl border p-6 space-y-3",
                        isDark ? "border-slate-800 bg-slate-800/40" : "border-slate-200 bg-slate-50"
                      )}
                    >
                      <p className="text-sm italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                      <footer className="text-xs font-semibold">
                        {t.author} <span className="opacity-65 font-normal">· {t.role}</span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </section>
            );
          }

          if (block.type === "blog_feed") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-4xl mx-auto space-y-6">
                <h2 className="text-2xl font-bold">{block.heading || "Latest Posts"}</h2>
                {publishedPosts.length === 0 ? (
                  <p className="text-sm opacity-70">No published posts yet.</p>
                ) : (
                  <div className="space-y-4">
                    {publishedPosts.map((post) => (
                      <article
                        key={post.id}
                        className={cn(
                          "rounded-2xl border p-6 space-y-2",
                          isDark ? "border-slate-800 bg-slate-800/40" : "border-slate-200 bg-white"
                        )}
                      >
                        <div className="text-xs font-semibold" style={{ color: primary }}>
                          {post.category} · {post.publishedAt} · {post.author}
                        </div>
                        <h3 className="text-lg font-bold">{post.title}</h3>
                        <p className="text-sm opacity-80">{post.excerpt}</p>
                        <p className="text-xs opacity-70 pt-1">{post.content}</p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          }

          if (block.type === "about") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-3xl mx-auto space-y-3">
                <h2 className="text-2xl font-bold">{block.heading}</h2>
                <p className="text-base opacity-80 leading-relaxed">{block.body}</p>
              </section>
            );
          }

          if (block.type === "faq") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-3xl mx-auto space-y-4">
                <h2 className="text-2xl font-bold">{block.heading}</h2>
                <div className="space-y-3">
                  {(block.items || []).map((faq, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "rounded-xl border p-4",
                        isDark ? "border-slate-800" : "border-slate-200"
                      )}
                    >
                      <div className="font-semibold text-sm">{faq.q}</div>
                      <div className="text-xs opacity-75 mt-1">{faq.a}</div>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (block.type === "contact") {
            return (
              <section key={block.id} className="px-6 py-12 max-w-3xl mx-auto space-y-4">
                <h2 className="text-2xl font-bold">{block.heading}</h2>
                <div
                  className={cn(
                    "rounded-2xl border p-6 space-y-3 text-sm",
                    isDark ? "border-slate-800 bg-slate-800/40" : "border-slate-200 bg-slate-50"
                  )}
                >
                  {block.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" style={{ color: primary }} />
                      <span>{block.email}</span>
                    </div>
                  )}
                  {block.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" style={{ color: primary }} />
                      <span>{block.phone}</span>
                    </div>
                  )}
                  {block.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" style={{ color: primary }} />
                      <span>{block.address}</span>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          return (
            <section
              key={block.id}
              className="px-6 py-12 my-4 mx-auto max-w-4xl rounded-2xl text-center text-white"
              style={{ backgroundColor: primary }}
            >
              <h2 className="text-2xl font-bold">{block.heading}</h2>
              {block.subheading && <p className="text-sm opacity-90 mt-2">{block.subheading}</p>}
            </section>
          );
        })}
      </main>

      {/* Newsletter Bar Plugin */}
      {site.plugins.newsletterBar && (
        <div
          className={cn(
            "px-6 py-6 border-t text-center",
            isDark ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-slate-50"
          )}
        >
          <div className="text-sm font-bold mb-2">Subscribe to {site.siteTitle} Updates</div>
          <div className="flex items-center justify-center gap-2 max-w-md mx-auto">
            <input
              type="email"
              placeholder="you@example.com"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 bg-white"
            />
            <button
              type="button"
              className="px-4 py-1.5 rounded-lg text-white text-xs font-semibold"
              style={{ backgroundColor: primary }}
            >
              Subscribe
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer
        className={cn(
          "px-6 py-6 border-t text-center text-xs opacity-70",
          isDark ? "border-slate-800" : "border-slate-200"
        )}
      >
        {site.footerText}
      </footer>

      {/* WhatsApp Floating Plugin */}
      {site.plugins.whatsappWidget && (
        <a
          href={`https://wa.me/${site.plugins.whatsappNumber.replace(/[^0-9]/g, "")}`}
          target="_blank"
          rel="noreferrer"
          title="Chat on WhatsApp"
          className="fixed bottom-5 right-5 w-11 h-11 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg flex items-center justify-center"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
      )}
    </div>
  );
}
