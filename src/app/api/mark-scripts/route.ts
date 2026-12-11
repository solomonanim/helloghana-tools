import { NextResponse } from "next/server";

interface SchemeQuestionPayload {
  id: string;
  label: string;
  type: "mcq" | "short" | "essay";
  maxMarks: number;
  expected: string;
  rubricNote?: string;
}

export interface AiMarkedQuestion {
  questionId: string;
  studentAnswer: string;
  awarded: number;
  maxMarks: number;
  isCorrect: boolean;
  remark: string;
  yPct: number; // 0-100 vertical position on paper
  xPct: number; // 0-100 horizontal position on paper
}

export interface AiMarkedPaperResponse {
  studentName?: string;
  indexNumber?: string;
  overallRemark: string;
  results: AiMarkedQuestion[];
  provider: "gemini-2.5-flash" | "local";
}

export async function POST(req: Request) {
  let scheme: SchemeQuestionPayload[] = [];
  let schemeSummary = "";
  let rawText = "";
  let imageBase64 = "";
  let mimeType = "image/jpeg";

  try {
    const body = await req.json();
    scheme = Array.isArray(body?.scheme) ? body.scheme : [];
    schemeSummary = typeof body?.schemeSummary === "string" ? body.schemeSummary : "";
    rawText = typeof body?.rawText === "string" ? body.rawText : "";
    imageBase64 = typeof body?.imageBase64 === "string" ? body.imageBase64 : "";
    mimeType = typeof body?.mimeType === "string" ? body.mimeType : "image/jpeg";
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || (!imageBase64 && !rawText.trim())) {
    return NextResponse.json({ fallback: true, provider: "local" });
  }

  const schemeText = scheme
    .map(
      (q, i) =>
        `${i + 1}. [${q.id}] ${q.label} (${q.type}, max ${q.maxMarks} marks): Expected="${q.expected}"${
          q.rubricNote ? ` | Note: ${q.rubricNote}` : ""
        }`
    )
    .join("\n");

  const prompt = `You are an experienced human school teacher marking a student's handwritten or typed exam paper.
Read the student's work carefully (from the attached image and/or OCR text) and grade each question fairly like a human teacher—accepting valid synonyms, partial credit for partially correct steps/points, and recognizing handwritten numbers/math steps.

Marking Scheme:
${schemeText}
${schemeSummary ? `\nAdditional Marking Guide:\n${schemeSummary}` : ""}
${rawText ? `\nExtracted Text (may have OCR noise):\n${rawText}` : ""}

Return ONLY valid JSON matching this exact structure:
{
  "studentName": "Detected student name if visible, or empty string",
  "indexNumber": "Detected roll/index number if visible, or empty string",
  "overallRemark": "Short human teacher remark like 'Very Good!', 'Good work!', 'Fair attempt', or 'See me'",
  "results": [
    {
      "questionId": "exact id from marking scheme",
      "studentAnswer": "brief transcription of what student wrote",
      "awarded": 0,
      "maxMarks": 2,
      "isCorrect": true,
      "remark": "short 2-4 word teacher note",
      "yPct": 22,
      "xPct": 82
    }
  ]
}
CRITICAL SPATIAL PLACEMENT RULES (mark like a real human teacher):
- Look at the actual vertical position (0 = very top edge of image, 100 = very bottom edge of image) of EACH student answer on the page.
- Set "yPct" to the exact vertical position (0..95) of the RIGHT END / LAST LINE of that specific question's written answer—NEVER space marks evenly into blank empty lines below the writing!
- Set "xPct" (typically 76..90) to the clear right-hand margin beside that answer so the red checkmark and circled mark sit next to the answer without covering the student's handwriting.
- If a question was not answered on the page, set "awarded": 0, "isCorrect": false, "remark": "Not answered".`;

  try {
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      { text: prompt },
    ];
    if (imageBase64) {
      const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
      parts.push({
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      });
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1200,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ fallback: true, provider: "local" });
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return NextResponse.json({ fallback: true, provider: "local" });
    }

    const parsed = JSON.parse(text) as Partial<AiMarkedPaperResponse>;
    return NextResponse.json({
      studentName: parsed.studentName || "",
      indexNumber: parsed.indexNumber || "",
      overallRemark: parsed.overallRemark || "Good!",
      results: Array.isArray(parsed.results) ? parsed.results : [],
      provider: "gemini-2.5-flash",
    });
  } catch {
    return NextResponse.json({ fallback: true, provider: "local" });
  }
}
