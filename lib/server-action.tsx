'use server';
import { getGroqTextResponse } from "@/lib/utils";

const BASE_SYSTEM_PROMPT = `You are an assistant that converts meeting transcripts into clear, actionable summaries.
Return concise, faithful content. Use markdown sections in this order:
- Executive Summary
- Key Decisions
- Action Items (owner, due date)
- Risks/Blocked
- Notes
Follow any custom instruction precisely.`;

export async function summarizeTranscript(
  transcript: string,
  customInstruction: string
): Promise<string | null> {
  const systemPrompt = `${BASE_SYSTEM_PROMPT}\n\nCustom Instruction: ${customInstruction}`;
  return getGroqTextResponse(systemPrompt, transcript);
}
