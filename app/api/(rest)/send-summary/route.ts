import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SuccessResponse {
  success: true;
  sent: string[];
}
interface ErrorResponse {
  error: string;
}
type ApiResponse = SuccessResponse | ErrorResponse;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeRecipients(input: unknown): string[] {
  if (!input) return [];
  if (Array.isArray(input)) return input.flatMap((v) => normalizeRecipients(v));
  if (typeof input === "string") {
    return input
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json<ApiResponse>(
        { error: "Server misconfiguration: RESEND_API_KEY not set" },
        { status: 500 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return NextResponse.json<ApiResponse>(
        { error: "Content-Type must be application/json" },
        { status: 415 }
      );
    }

    const body = (await req.json()) as {
      to?: string | string[];
      subject?: string;
      summary?: string;
      from?: string;
    };

    const recipients = normalizeRecipients(body.to);
    if (!recipients.length) {
      return NextResponse.json<ApiResponse>(
        { error: "At least one recipient email is required (field: to)" },
        { status: 400 }
      );
    }

    const invalid = recipients.filter((r) => !EMAIL_REGEX.test(r));
    if (invalid.length) {
      return NextResponse.json<ApiResponse>(
        { error: `Invalid email(s): ${invalid.join(", ")}` },
        { status: 400 }
      );
    }

    const summary = (body.summary || "").trim();
    if (!summary) {
      return NextResponse.json<ApiResponse>(
        { error: "Field 'summary' (email body) is required" },
        { status: 400 }
      );
    }

    const subject = (body.subject || "Meeting Summary").slice(0, 150);

    const fromAddress =
      body.from || process.env.MAIL_FROM || "himmat@resend.dev";

    const escaped = summary
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const html = escaped
      .split(/\n{2,}/)
      .map(
        (para) =>
          `<p style=\"margin:0 0 12px; line-height:1.4; font-family:system-ui,sans-serif;\">${para.replace(
            /\n/g,
            "<br/>"
          )}</p>`
      )
      .join("\n");

    const resendResp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: recipients,
        subject,
        html,
        text: summary,
      }),
    });

    if (!resendResp.ok) {
      const errJson = await resendResp.json().catch(() => ({}));
      return NextResponse.json<ApiResponse>(
        {
          error:
            errJson.error?.message ||
            `Email send failed (${resendResp.status})`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json<ApiResponse>({ success: true, sent: recipients });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unexpected server error";
    return NextResponse.json<ApiResponse>({ error: message }, { status: 500 });
  }
}
