"use client";

import { useState, FormEvent } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recipients, setRecipients] = useState("");
  const [emailSubject, setEmailSubject] = useState("Meeting Summary");
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSummary("");

    if (!file) {
      setError("Please select a .txt file.");
      return;
    }
    if (!prompt.trim()) {
      setError("Please enter a prompt.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("prompt", prompt);

    try {
      setLoading(true);
      const res = await fetch("/api/summarize", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      const data = (await res.json()) as { summary?: string; error?: string };
      if (data.error) throw new Error(data.error);
      setSummary(data.summary || "No summary returned.");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || "Unexpected error");
      } else {
        setError("Unexpected error");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSendEmail() {
    setSendResult(null);
    if (!summary.trim()) {
      setSendResult("No summary to send");
      return;
    }
    if (!recipients.trim()) {
      setSendResult("Enter at least one recipient email address");
      return;
    }
    try {
      setSending(true);
      const res = await fetch("/api/send-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipients,
          subject: emailSubject,
          summary,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Send failed (${res.status})`);
      }
      setSendResult(`Sent to: ${(data.sent || []).join(", ")}`);
    } catch (e: unknown) {
      setSendResult(e instanceof Error ? e.message : "Failed to send email");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem",
        padding: "2rem",
        maxWidth: 800,
        margin: "0 auto",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1>Meeting Transcript Summarizer</h1>
      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
      >
        <div>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
            Transcript (.txt)
          </label>
          <input
            type="file"
            accept="text/plain,.txt"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setFile(f);
            }}
          />
          {file && (
            <small style={{ display: "block", marginTop: 4 }}>
              {file.name} ({Math.round(file.size / 1024)} KB)
            </small>
          )}
        </div>
        <div>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
            Custom Prompt
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            style={{ width: "100%", padding: 8, fontFamily: "inherit" }}
            placeholder="e.g. Summarize in bullet points focusing on action items and owners"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "0.75rem 1rem",
            fontWeight: 600,
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Generating..." : "Generate Summary"}
        </button>
      </form>

      {error && (
        <div style={{ color: "#b00020", fontSize: 14 }} role="alert">
          {error}
        </div>
      )}

      {summary && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 style={{ margin: 0 }}>Editable Summary</h2>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={16}
            style={{
              width: "100%",
              padding: 12,
              fontFamily: "monospace",
              lineHeight: 1.4,
            }}
          />
          <div
            style={{
              borderTop: "1px solid #ddd",
              paddingTop: 12,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <h3 style={{ margin: 0 }}>Share via Email</h3>
            <label style={{ fontSize: 14, fontWeight: 600 }}>
              Recipients
              <textarea
                value={recipients}
                onChange={(e) => setRecipients(e.target.value)}
                rows={2}
                placeholder="alice@example.com, bob@example.com"
                style={{
                  width: "100%",
                  marginTop: 4,
                  padding: 8,
                  fontFamily: "inherit",
                }}
              />
              <small style={{ opacity: 0.7 }}>
                Separate multiple emails with commas, semicolons, or new lines.
              </small>
            </label>
            <label style={{ fontSize: 14, fontWeight: 600 }}>
              Subject
              <input
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                style={{
                  width: "100%",
                  marginTop: 4,
                  padding: 8,
                  fontFamily: "inherit",
                }}
              />
            </label>
            <button
              type="button"
              onClick={handleSendEmail}
              disabled={sending}
              style={{
                padding: "0.6rem 1rem",
                fontWeight: 600,
                cursor: sending ? "not-allowed" : "pointer",
              }}
            >
              {sending ? "Sending..." : "Send Summary Email"}
            </button>
            {sendResult && (
              <div
                style={{
                  fontSize: 13,
                  color: sendResult.startsWith("Sent") ? "#0a7a0a" : "#b00020",
                }}
              >
                {sendResult}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
