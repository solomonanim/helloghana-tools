export type SiteBlockType =
  | "hero"
  | "features"
  | "about"
  | "pricing"
  | "testimonials"
  | "blog_feed"
  | "faq"
  | "cta"
  | "contact";

export interface SiteBlock {
  id: string;
  type: SiteBlockType;
  heading?: string;
  subheading?: string;
  body?: string;
  ctaText?: string;
  secondaryCta?: string;
  email?: string;
  phone?: string;
  address?: string;
  items?: Array<{
    title?: string;
    description?: string;
    name?: string;
    price?: string;
    features?: string[];
    quote?: string;
    author?: string;
    role?: string;
    q?: string;
    a?: string;
  }>;
}

export interface SitePage {
  id: string;
  title: string;
  slug: string;
  blocks: SiteBlock[];
}

export interface SitePost {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  publishedAt: string;
  status: "published" | "draft";
}

export type SiteThemeId = "modern" | "ghana-gold" | "editorial" | "campus-blue" | "emerald";

export interface SitePlugins {
  whatsappWidget: boolean;
  whatsappNumber: string;
  momoBadge: boolean;
  newsletterBar: boolean;
  seoMeta: boolean;
}

export interface SiteProject {
  id: string;
  siteTitle: string;
  tagline: string;
  siteType: string;
  themeId: SiteThemeId;
  primaryColor: string;
  fontStyle: "sans" | "serif" | "mono";
  footerText: string;
  pages: SitePage[];
  posts: SitePost[];
  plugins: SitePlugins;
  updatedAt: number;
}

export const SITE_TYPES = [
  "Business & Agency",
  "School & Campus",
  "E-Commerce & Shop",
  "Portfolio & Creator",
  "Church & NGO",
  "Blog & Magazine",
];

export const SITE_THEMES: Array<{
  id: SiteThemeId;
  name: string;
  bg: string;
  text: string;
  accent: string;
}> = [
  { id: "modern", name: "Modern Clean", bg: "#ffffff", text: "#0f172a", accent: "#2563eb" },
  { id: "ghana-gold", name: "Ghana Gold & Obsidian", bg: "#0f172a", text: "#f8fafc", accent: "#f59e0b" },
  { id: "editorial", name: "Editorial Serif", bg: "#fafaf9", text: "#1c1917", accent: "#b91c1c" },
  { id: "campus-blue", name: "Campus Royal", bg: "#f8fafc", text: "#0f172a", accent: "#1d4ed8" },
  { id: "emerald", name: "Emerald Tech", bg: "#ffffff", text: "#064e3b", accent: "#059669" },
];

export const BLOCK_LABELS: Record<SiteBlockType, string> = {
  hero: "Hero Banner",
  features: "Features / Services Grid",
  about: "About / Story Section",
  pricing: "Pricing Plans (GH₵)",
  testimonials: "Testimonials",
  blog_feed: "Blog Posts Feed",
  faq: "FAQ Accordion",
  cta: "Call to Action",
  contact: "Contact & Location",
};

export function generateLocalSite(input: {
  prompt: string;
  brandName: string;
  siteType: string;
  primaryColor: string;
}): SiteProject {
  const brand = input.brandName.trim() || "Accra Digital Studio";
  const desc =
    input.prompt.trim() ||
    `${brand} delivers modern ${input.siteType.toLowerCase()} solutions built for Ghana and beyond.`;

  const isSchool = input.siteType.includes("School");
  const isShop = input.siteType.includes("Shop");

  return {
    id: `site-${Date.now()}`,
    siteTitle: brand,
    tagline: desc.slice(0, 90),
    siteType: input.siteType,
    themeId: "modern",
    primaryColor: input.primaryColor || "#2563eb",
    fontStyle: "sans",
    footerText: `© ${new Date().getFullYear()} ${brand}. Built with SitePress AI.`,
    plugins: {
      whatsappWidget: true,
      whatsappNumber: "+233240000000",
      momoBadge: true,
      newsletterBar: true,
      seoMeta: true,
    },
    pages: [
      {
        id: "home",
        title: "Home",
        slug: "index",
        blocks: [
          {
            id: "b-hero",
            type: "hero",
            heading: `${brand} — ${
              isSchool
                ? "Empowering Students & Educators"
                : isShop
                ? "Quality Products Delivered Across Ghana"
                : "Modern Digital Experiences Built for Impact"
            }`,
            subheading: desc,
            ctaText: isShop ? "Shop Now" : isSchool ? "Apply Today" : "Get Started",
            secondaryCta: "Learn More",
          },
          {
            id: "b-feat",
            type: "features",
            heading: isSchool ? "Academic Programs & Facilities" : "Core Capabilities",
            items: [
              {
                title: isShop ? "Nationwide Delivery" : "Fast & Reliable",
                description:
                  "Optimized workflows and responsive service across Accra, Kumasi, Takoradi, and Tamale.",
              },
              {
                title: "Mobile Money Ready",
                description:
                  "Seamless MTN MoMo, Telecel Cash, and card-friendly checkout & invoicing.",
              },
              {
                title: "24/7 Local Support",
                description:
                  "Dedicated support team reachable via WhatsApp, email, and phone.",
              },
            ],
          },
          {
            id: "b-price",
            type: "pricing",
            heading: isShop ? "Featured Packages" : "Transparent Pricing (GH₵)",
            items: [
              {
                name: "Starter",
                price: "GH₵ 250",
                features: ["Core setup & onboarding", "Email & WhatsApp support", "Mobile responsive"],
              },
              {
                name: "Growth",
                price: "GH₵ 650",
                features: ["Everything in Starter", "Custom domain & SEO", "MoMo payment integration"],
              },
              {
                name: "Enterprise",
                price: "GH₵ 1,500",
                features: ["Priority SLA", "Custom integrations", "Dedicated account manager"],
              },
            ],
          },
          {
            id: "b-test",
            type: "testimonials",
            heading: "What People Say",
            items: [
              {
                quote: `${brand} transformed how our team operates. Everything is fast, clean, and reliable.`,
                author: "Kwame Boateng",
                role: "Operations Lead, Accra",
              },
              {
                quote: "Best experience we have had with a local digital platform in Ghana.",
                author: "Abena Mensah",
                role: "Director, Kumasi",
              },
            ],
          },
          {
            id: "b-cta",
            type: "cta",
            heading: `Start with ${brand} today`,
            subheading: "Launch in minutes with zero technical headaches.",
            ctaText: "Contact Us",
          },
        ],
      },
      {
        id: "about",
        title: "About",
        slug: "about",
        blocks: [
          {
            id: "b-about",
            type: "about",
            heading: `About ${brand}`,
            body: `${brand} was founded with a simple mission: to bring world-class ${input.siteType.toLowerCase()} quality to communities and businesses across Ghana. ${desc}`,
          },
          {
            id: "b-faq",
            type: "faq",
            heading: "Frequently Asked Questions",
            items: [
              {
                q: "How quickly can I get started?",
                a: "You can reach out or place an order immediately—our team responds within 2 hours.",
              },
              {
                q: "Do you accept Mobile Money (MoMo)?",
                a: "Yes, we accept MTN MoMo, Telecel Cash, AT Money, and bank transfers.",
              },
            ],
          },
        ],
      },
      {
        id: "blog",
        title: "Blog",
        slug: "blog",
        blocks: [
          {
            id: "b-blog",
            type: "blog_feed",
            heading: "Latest Stories & Updates",
          },
        ],
      },
      {
        id: "contact",
        title: "Contact",
        slug: "contact",
        blocks: [
          {
            id: "b-contact",
            type: "contact",
            heading: "Get in Touch",
            email: "hello@helloghana.app",
            phone: "+233 24 000 0000",
            address: "East Legon, Accra, Ghana",
          },
        ],
      },
    ],
    posts: [
      {
        id: "post-1",
        title: `Welcome to ${brand}`,
        category: "Announcement",
        excerpt: `Discover how ${brand} is raising the bar for ${input.siteType.toLowerCase()} in Ghana.`,
        content: `We are thrilled to launch the new digital home of ${brand}. Explore our pages, read our updates, and reach out anytime via WhatsApp or email.`,
        author: `${brand} Team`,
        publishedAt: new Date().toISOString().slice(0, 10),
        status: "published",
      },
      {
        id: "post-2",
        title: "5 Tips for Growing Your Digital Presence in 2026",
        category: "Guide",
        excerpt: "Practical steps to reach more customers and students online across West Africa.",
        content: "Consistency, mobile-first speed, clear GH₵ pricing, and instant WhatsApp communication are the pillars of digital trust.",
        author: "Editorial Desk",
        publishedAt: new Date().toISOString().slice(0, 10),
        status: "published",
      },
    ],
    updatedAt: Date.now(),
  };
}

export function encodeSitePayload(site: SiteProject): string {
  const json = JSON.stringify(site);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSitePayload(token: string): SiteProject | null {
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as SiteProject;
    if (!parsed || !parsed.id || !Array.isArray(parsed.pages)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportPageToHtml(site: SiteProject, page: SitePage, isMultiPage = false): string {
  const theme = SITE_THEMES.find((t) => t.id === site.themeId) || SITE_THEMES[0];
  const primary = site.primaryColor || theme.accent;
  const isDark = site.themeId === "ghana-gold";
  const fontCss =
    site.fontStyle === "serif"
      ? "Georgia, Cambria, serif"
      : site.fontStyle === "mono"
      ? "ui-monospace, SFMono-Regular, monospace"
      : "system-ui, -apple-system, sans-serif";

  const navLinks = site.pages
    .map((p) => {
      const href = isMultiPage ? `${p.slug}.html` : `#page-${p.slug}`;
      return `<a href="${href}" style="color:inherit;text-decoration:none;font-weight:600;font-size:14px;">${escapeHtml(
        p.title
      )}</a>`;
    })
    .join("");

  const publishedPosts = site.posts.filter((p) => p.status === "published");

  const blocksHtml = page.blocks
    .map((b) => {
      if (b.type === "hero") {
        return `<section style="padding:72px 24px;text-align:center;max-width:900px;margin:0 auto;">
          <h1 style="font-size:40px;line-height:1.15;margin:0 0 16px;">${escapeHtml(b.heading || "")}</h1>
          <p style="font-size:18px;opacity:0.8;max-width:640px;margin:0 auto 28px;">${escapeHtml(b.subheading || "")}</p>
          <a href="#contact" style="display:inline-block;background:${primary};color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:700;">${escapeHtml(
            b.ctaText || "Get Started"
          )}</a>
        </section>`;
      }
      if (b.type === "features") {
        const cards = (b.items || [])
          .map(
            (it) => `<div style="border:1px solid ${
              isDark ? "#334155" : "#e2e8f0"
            };border-radius:14px;padding:24px;">
            <h3 style="margin:0 0 8px;font-size:18px;">${escapeHtml(it.title || "")}</h3>
            <p style="margin:0;opacity:0.8;font-size:14px;line-height:1.6;">${escapeHtml(it.description || "")}</p>
          </div>`
          )
          .join("");
        return `<section style="padding:48px 24px;max-width:1040px;margin:0 auto;">
          <h2 style="text-align:center;font-size:28px;margin:0 0 32px;">${escapeHtml(b.heading || "")}</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;">${cards}</div>
        </section>`;
      }
      if (b.type === "pricing") {
        const cards = (b.items || [])
          .map(
            (it) => `<div style="border:1px solid ${
              isDark ? "#334155" : "#e2e8f0"
            };border-radius:14px;padding:24px;">
            <div style="font-weight:700;font-size:16px;">${escapeHtml(it.name || "")}</div>
            <div style="font-size:28px;font-weight:800;color:${primary};margin:10px 0;">${escapeHtml(it.price || "")}</div>
            <ul style="padding-left:18px;margin:12px 0 0;font-size:14px;opacity:0.85;">${(it.features || [])
              .map((f) => `<li>${escapeHtml(f)}</li>`)
              .join("")}</ul>
          </div>`
          )
          .join("");
        return `<section style="padding:48px 24px;max-width:1040px;margin:0 auto;">
          <h2 style="text-align:center;font-size:28px;margin:0 0 32px;">${escapeHtml(b.heading || "")}</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;">${cards}</div>
        </section>`;
      }
      if (b.type === "blog_feed") {
        const cards = publishedPosts
          .map(
            (p) => `<article style="border:1px solid ${
              isDark ? "#334155" : "#e2e8f0"
            };border-radius:14px;padding:24px;">
            <div style="font-size:12px;color:${primary};font-weight:700;">${escapeHtml(p.category)} · ${escapeHtml(p.publishedAt)}</div>
            <h3 style="margin:8px 0;font-size:20px;">${escapeHtml(p.title)}</h3>
            <p style="margin:0;opacity:0.8;font-size:14px;line-height:1.6;">${escapeHtml(p.excerpt)}</p>
          </article>`
          )
          .join("");
        return `<section style="padding:48px 24px;max-width:1040px;margin:0 auto;">
          <h2 style="font-size:28px;margin:0 0 24px;">${escapeHtml(b.heading || "Blog")}</h2>
          <div style="display:grid;gap:20px;">${cards}</div>
        </section>`;
      }
      if (b.type === "about") {
        return `<section style="padding:48px 24px;max-width:800px;margin:0 auto;">
          <h2 style="font-size:28px;margin:0 0 16px;">${escapeHtml(b.heading || "")}</h2>
          <p style="font-size:16px;line-height:1.75;opacity:0.85;">${escapeHtml(b.body || "")}</p>
        </section>`;
      }
      if (b.type === "contact") {
        return `<section id="contact" style="padding:48px 24px;max-width:720px;margin:0 auto;">
          <h2 style="font-size:28px;margin:0 0 16px;">${escapeHtml(b.heading || "Contact")}</h2>
          <p style="font-size:15px;">Email: ${escapeHtml(b.email || "")} · Phone: ${escapeHtml(
          b.phone || ""
        )} · Address: ${escapeHtml(b.address || "")}</p>
        </section>`;
      }
      return `<section style="padding:40px 24px;text-align:center;max-width:800px;margin:0 auto;">
        <h2 style="font-size:26px;margin:0 0 12px;">${escapeHtml(b.heading || "")}</h2>
        <p style="opacity:0.8;">${escapeHtml(b.subheading || b.body || "")}</p>
      </section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(site.siteTitle)} — ${escapeHtml(page.title)}</title>
  <meta name="description" content="${escapeHtml(site.tagline)}" />
</head>
<body style="margin:0;background:${theme.bg};color:${theme.text};font-family:${fontCss};">
  <header style="border-bottom:1px solid ${isDark ? "#334155" : "#e2e8f0"};padding:16px 24px;display:flex;align-items:center;justify-content:space-between;max-width:1100px;margin:0 auto;">
    <strong style="font-size:18px;color:${primary};">${escapeHtml(site.siteTitle)}</strong>
    <nav style="display:flex;gap:20px;">${navLinks}</nav>
  </header>
  <main>${blocksHtml}</main>
  <footer style="border-top:1px solid ${isDark ? "#334155" : "#e2e8f0"};padding:28px 24px;text-align:center;font-size:13px;opacity:0.75;margin-top:48px;">
    ${escapeHtml(site.footerText)}
  </footer>
</body>
</html>`;
}
