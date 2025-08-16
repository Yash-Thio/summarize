
export async function getGroqTextResponse(
  system: string,
  user: string
): Promise<string | null> {
  const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.4,
      max_tokens: 1024,
      top_p: 1,
      stream: false,
      stop: null,
    }),
  }).then(
    (r) =>
      r.json() as Promise<{
        choices?: { message?: { content?: string } }[];
      }>
  );
  const text = resp.choices?.[0]?.message?.content?.trim();
  return text || null;
}
