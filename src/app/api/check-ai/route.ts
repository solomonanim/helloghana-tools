import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { text = "" } = (await req.json()) as { text?: string };
    const lower = text.toLowerCase();
    const markers = [
      "furthermore",
      "moreover",
      "it is important to note",
      "in conclusion",
      "comprehensive",
      "delve",
      "significantly",
    ];
    const hits = markers.filter((m) => lower.includes(m)).length;
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const avgLen = sentences.length
      ? text.split(/\s+/).length / sentences.length
      : 0;
    const uniformityBoost = avgLen >= 16 && avgLen <= 25 ? 18 : 6;
    const aiProbability = Math.min(95, Math.max(5, hits * 18 + uniformityBoost));

    return NextResponse.json({
      aiProbability,
      markerCount: hits,
      provider: "hello-ghana-stylometry-v1",
      disclaimer: "Stylometric heuristic estimate only; not definitive proof.",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
