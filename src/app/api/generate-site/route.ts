import { NextResponse } from "next/server";

export async function POST(req: Request) {
  let prompt = "";
  let siteType = "Business & Agency";
  let brandName = "Accra Digital Studio";
  let primaryColor = "#2563eb";

  try {
    const body = await req.json();
    prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    siteType = typeof body?.siteType === "string" ? body.siteType : siteType;
    brandName = typeof body?.brandName === "string" && body.brandName.trim() ? body.brandName.trim() : brandName;
    primaryColor = typeof body?.primaryColor === "string" ? body.primaryColor : primaryColor;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || !prompt) {
    return NextResponse.json({ fallback: true, provider: "local" });
  }

  const systemPrompt = `You are a senior WordPress web architect and copywriter.
Generate a complete, realistic, multi-page website JSON for:
- Brand Name: ${brandName}
- Site Type: ${siteType}
- Primary Color: ${primaryColor}
- User Prompt: ${prompt}

Return ONLY valid JSON with this exact schema:
{
  "siteTitle": "${brandName}",
  "tagline": "Short punchy tagline",
  "pages": [
    {
      "id": "home",
      "title": "Home",
      "slug": "index",
      "blocks": [
        { "id": "b1", "type": "hero", "heading": "...", "subheading": "...", "ctaText": "Get Started", "secondaryCta": "Learn More" },
        { "id": "b2", "type": "features", "heading": "Why Choose Us", "items": [{ "title": "...", "description": "..." }, { "title": "...", "description": "..." }, { "title": "...", "description": "..." }] },
        { "id": "b3", "type": "pricing", "heading": "Simple Transparent Plans", "items": [{ "name": "Starter", "price": "GH₵ 250", "features": ["...", "..."] }, { "name": "Growth", "price": "GH₵ 650", "features": ["...", "..."] }, { "name": "Enterprise", "price": "GH₵ 1,500", "features": ["...", "..."] }] },
        { "id": "b4", "type": "testimonials", "heading": "Trusted by Clients", "items": [{ "quote": "...", "author": "Kwame Mensah", "role": "Founder" }, { "quote": "...", "author": "Esi Boateng", "role": "Director" }] },
        { "id": "b5", "type": "cta", "heading": "Ready to get started?", "subheading": "...", "ctaText": "Contact Us Today" }
      ]
    },
    {
      "id": "about",
      "title": "About",
      "slug": "about",
      "blocks": [
        { "id": "a1", "type": "about", "heading": "Our Story", "body": "..." },
        { "id": "a2", "type": "faq", "heading": "Frequently Asked Questions", "items": [{ "q": "...", "a": "..." }, { "q": "...", "a": "..." }] }
      ]
    },
    {
      "id": "blog",
      "title": "Blog",
      "slug": "blog",
      "blocks": [
        { "id": "bl1", "type": "blog_feed", "heading": "Latest Updates & Articles" }
      ]
    },
    {
      "id": "contact",
      "title": "Contact",
      "slug": "contact",
      "blocks": [
        { "id": "c1", "type": "contact", "heading": "Get in Touch", "email": "hello@example.com", "phone": "+233 24 000 0000", "address": "East Legon, Accra, Ghana" }
      ]
    }
  ],
  "posts": [
    { "id": "p1", "title": "...", "category": "News", "excerpt": "...", "content": "...", "author": "${brandName} Team" },
    { "id": "p2", "title": "...", "category": "Guide", "excerpt": "...", "content": "...", "author": "${brandName} Team" }
  ]
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ fallback: true, provider: "local" });
    }

    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(raw);
    return NextResponse.json({ site: parsed, provider: "gemini-2.5-flash" });
  } catch {
    return NextResponse.json({ fallback: true, provider: "local" });
  }
}
