import type { NextRequest } from "next/server";
import { streamAssistant, type ChatMessage } from "@/lib/design/assistant";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Streaming endpoint for the design assistant, returns an NDJSON token stream. */
export async function POST(req: NextRequest) {
  let message = "";
  let history: ChatMessage[] = [];
  try {
    const body = await req.json();
    message = String(body.message ?? "").slice(0, 500);
    if (Array.isArray(body.history)) {
      history = body.history
        .filter(
          (m: unknown): m is ChatMessage =>
            !!m &&
            typeof (m as ChatMessage).content === "string" &&
            ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant")
        )
        .slice(-8);
    }
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  if (!message.trim()) return new Response("Empty message", { status: 400 });

  const stream = await streamAssistant(message, history);
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
