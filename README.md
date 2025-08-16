<p align="center"> <img src="Untitled-2025-08-17-0123.png" alt="App Screenshot" width="500" /> </p>

## Project Overview

An AI‑powered meeting transcript summarizer that:

1. Accepts a raw `.txt` transcript upload.
2. Lets the user supply a custom instruction (prompt tailoring audience / style).
3. Generates a structured, markdown summary via Groq LLM.
4. Allows inline editing of the returned summary in the browser.
5. Sends the (edited) summary to one or more recipients via an email API endpoint.

## High‑Level Architecture

- UI (Next.js App Router, React Client Component) handles file input, prompt, summary editing, and email sharing.
- API Route `/api/summarize` (multipart/form-data) validates file + prompt, truncates oversize transcripts, calls a server action that wraps the Groq model, returns structured markdown.
- API Route `/api/send-summary` (JSON) validates email list & summary body, converts lightweight markdown-ish text into basic HTML, sends email (currently using Resend HTTP API).
- Shared server logic (`lib/server-action.tsx`, `lib/utils.tsx`) isolates prompt engineering & Groq call helpers.

## Tech Stack

Next js, TypeScript, Tailwind CSS, GROQ, Resend API

## Summarization Strategy

Base system prompt enforces a consistency:

```
Executive Summary
Key Decisions
Action Items (owner, due date)
Risks/Blocked
Notes
```

The custom user instruction is appended so the model can adapt tone / focus.
Temperature is kept low (0.4) to favor determinism and factual faithfulness. Input is truncated beyond 40k chars as a temporary safeguard; future enhancements could implement chunking & iterative summarization.

## API Endpoints

### POST /api/summarize

- Content-Type: multipart/form-data
- Fields: `file` (txt), `prompt` (string)
- Returns: `{ summary, truncated?, inputChars, usedChars }` or `{ error }`
- Validation: size ≤ 1MB, text only, non-empty prompt & transcript.

### POST /api/send-summary

- Content-Type: application/json
- Body: `{ to, subject?, summary, from? }`
- Splits recipients by comma / semicolon / newline, validates format.
- Returns: `{ success: true, sent: [...] }` or `{ error }`.

## Frontend Flow

1. User selects `.txt` file & enters custom prompt.
2. FormData POST → `/api/summarize`.
3. Summary displayed in editable `<textarea>` (user can revise output before sharing).
4. User enters recipients + optional subject; POST JSON → `/api/send-summary`.
5. Success / error feedback displayed inline.

## Email Sending

Domain verification with Resend is not feasible for me so it only sends mail to my personal email id.

## Environment Variables

```
GROQ_API_KEY=your_groq_key
RESEND_API_KEY=your_resend_key
MAIL_FROM=summaries@yourdomain.com
```

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
