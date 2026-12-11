import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { text = "", reference = "" } = (await req.json()) as {
      text?: string;
      reference?: string;
    };

    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3);

    const refSet = new Set(
      reference
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 3)
    );

    const matched = words.filter((w) => refSet.has(w)).length;
    const similarityPercent = words.length
      ? Math.min(100, Math.round((matched / words.length) * 100))
      : 0;

    return NextResponse.json({
      similarityPercent,
      matchedTokens: matched,
      totalTokens: words.length,
      provider: "hello-ghana-local-tfidf-v1",
      disclaimer: "Diagnostic similarity estimate only.",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
