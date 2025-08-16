import { NextRequest, NextResponse } from "next/server";
import { summarizeTranscript } from "@/lib/server-action";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 1_000_000; // ~1MB
const MAX_CHARS_FOR_MODEL = 40_000;

interface SummarizeSuccess {
  summary: string;
  truncated?: boolean;
  inputChars?: number;
  usedChars?: number;
}
interface ErrorResponse {
  error: string;
}

type ApiResponse = SummarizeSuccess | ErrorResponse;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      return NextResponse.json<ApiResponse>(
        { error: "Content-Type must be multipart/form-data" },
        { status: 415 }
      );
    }

    const formData = await req.formData();
    const fileEntry = formData.get("file");
    const promptEntry = formData.get("prompt");

    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json<ApiResponse>(
        { error: "Missing 'file' field (must be a .txt file)" },
        { status: 400 }
      );
    }
    const customPrompt =
      typeof promptEntry === "string" ? promptEntry.trim() : "";
    if (!customPrompt) {
      return NextResponse.json<ApiResponse>(
        { error: "Missing or empty 'prompt' field" },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0) {
      return NextResponse.json<ApiResponse>(
        { error: "Uploaded file is empty" },
        { status: 400 }
      );
    }
    if (fileEntry.size > MAX_FILE_BYTES) {
      return NextResponse.json<ApiResponse>(
        { error: `File too large. Max ${Math.round(MAX_FILE_BYTES / 1024)}KB` },
        { status: 413 }
      );
    }

    const mime = fileEntry.type || "text/plain";
    if (!mime.includes("text")) {
      return NextResponse.json<ApiResponse>(
        { error: "Only plain text transcript files are supported" },
        { status: 415 }
      );
    }

    const rawText = await fileEntry.text();
    const inputChars = rawText.length;
    if (!rawText.trim()) {
      return NextResponse.json<ApiResponse>(
        { error: "Transcript file has no usable text" },
        { status: 400 }
      );
    }

    let usedText = rawText;
    let truncated = false;
    if (rawText.length > MAX_CHARS_FOR_MODEL) {
      usedText = rawText.slice(0, MAX_CHARS_FOR_MODEL);
      truncated = true;
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json<ApiResponse>(
        { error: "Server misconfiguration: GROQ_API_KEY not set" },
        { status: 500 }
      );
    }

    const summary = await summarizeTranscript(usedText, customPrompt);
    if (!summary) {
      return NextResponse.json<ApiResponse>(
        { error: "Model returned no summary" },
        { status: 502 }
      );
    }

    return NextResponse.json<ApiResponse>({
      summary,
      truncated: truncated || undefined,
      inputChars,
      usedChars: usedText.length,
    });
  } catch (err: unknown) {
    console.error("/api/summarize error", err);
    const message =
      err instanceof Error ? err.message : "Unexpected server error";
    return NextResponse.json<ApiResponse>({ error: message }, { status: 500 });
  }
}
