import "server-only";
import { db } from "@/lib/db";
import { BUDGET_RANGES } from "@/lib/design/constants";
import { getActiveShippingMessage } from "@/lib/shipping-message";
import { getDefaultWarrantyTerm } from "@/lib/warranty-terms";

/**
 * AI Sales Assistant (Step 17).
 *
 * Like the space analyzer, this is a deterministic intent engine today so the
 * assistant works with no AI key. `answerQuestion` is the single seam: when a
 * chat model key is added, implement `answerWithAI(message, history, catalog)`
 * to return the SAME `AssistantReply` shape and nothing downstream changes.
 */

export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

export type AssistantProduct = {
  slug: string;
  name: string;
  image: string;
  price: number;
};

export type AssistantCta = { label: string; href: string };

export type AssistantReply = {
  reply: string;
  chips?: string[];
  products?: AssistantProduct[];
  cta?: AssistantCta | null;
  source: "rules" | "ai";
};

const DESIGN_CTA: AssistantCta = { label: "Start My Design", href: "/design/new" };

const STARTER_CHIPS = [
  "Recommend products for my patio",
  "What budget should I plan?",
  "Show me path lights",
  "How does Design My Space work?",
];

const has = (text: string, ...needles: string[]) =>
  needles.some((n) => text.includes(n));

async function searchCatalog(terms: string[], limit = 4): Promise<AssistantProduct[]> {
  const rows = await db.product.findMany({
    where: {
      OR: terms.flatMap((t) => [
        { name: { contains: t, mode: "insensitive" as const } },
        { subcategoryLabel: { contains: t, mode: "insensitive" as const } },
      ]),
    },
    select: { slug: true, name: true, image: true, price: true },
    orderBy: { price: "asc" },
    take: limit,
  });
  return rows.map((r) => ({ ...r, price: Number(r.price) }));
}

/** Keyword → catalog search terms for product-intent questions. */
const PRODUCT_TERMS: Record<string, string[]> = {
  path: ["path"],
  wall: ["wall", "sconce"],
  spot: ["spot", "flood"],
  step: ["step", "deck"],
  rgb: ["rgb"],
  fan: ["fan"],
  smart: ["smart", "rgb"],
  landscape: ["landscape", "garden", "kit", "transformer"],
  holiday: ["holiday", "permanent"],
};

function detectProductTerms(text: string): string[] {
  const terms = new Set<string>();
  for (const [key, vals] of Object.entries(PRODUCT_TERMS)) {
    if (text.includes(key)) vals.forEach((v) => terms.add(v));
  }
  if (has(text, "light", "lighting", "fixture") && terms.size === 0) {
    ["wall", "path", "spot"].forEach((v) => terms.add(v));
  }
  return [...terms];
}

function budgetReply(): AssistantReply {
  const lines = BUDGET_RANGES.filter((b) => Number.isFinite(b.max))
    .map((b) => `• ${b.value}`)
    .join("\n");
  return {
    source: "rules",
    reply:
      "Most outdoor lighting projects fall into one of these ranges:\n\n" +
      lines +
      "\n• $15,000+\n\nRun Design My Space and I'll build you Good / Better / Best " +
      "budgets from real product prices, with exact quantities, in under a minute.",
    cta: DESIGN_CTA,
    chips: ["Recommend products for my patio", "Show me path lights"],
  };
}

function howItWorksReply(): AssistantReply {
  return {
    source: "rules",
    reply:
      "Design My Space turns a photo into a complete project:\n\n" +
      "1. Upload a photo of your space\n" +
      "2. Tell us your style, size and goals\n" +
      "3. We map lighting zones and recommend the exact products + quantities\n" +
      "4. You get Good / Better / Best budgets and can add the whole project to cart\n\n" +
      "Want to try it now?",
    cta: DESIGN_CTA,
    chips: STARTER_CHIPS,
  };
}

function fallbackReply(): AssistantReply {
  return {
    source: "rules",
    reply:
      "I can help you design your outdoor space, recommend products, estimate a " +
      "budget, or answer questions about shipping, warranty and our trade program. " +
      "What would you like to do?",
    cta: DESIGN_CTA,
    chips: STARTER_CHIPS,
  };
}

async function rulesAnswer(message: string): Promise<AssistantReply> {
  const text = message.toLowerCase().trim();

  if (!text) return fallbackReply();

  if (has(text, "hello", "hi ", "hey", "hi", "start", "begin")) {
    return howItWorksReply();
  }

  if (has(text, "how does", "how do", "how it works", "how this works", "what is design", "explain")) {
    return howItWorksReply();
  }

  if (has(text, "budget", "cost", "price range", "how much", "afford", "estimate", "quote")) {
    return budgetReply();
  }

  if (has(text, "warranty")) {
    const warranty = await getDefaultWarrantyTerm();
    return {
      source: "rules",
      reply:
        `THH Living products are backed by a ${warranty.label}. ${warranty.text} You can ` +
        "register a product any time from your account.",
      cta: { label: "View Warranty", href: "/warranty" },
    };
  }

  if (has(text, "shipping", "delivery", "ship")) {
    const shippingMessage = await getActiveShippingMessage();
    return {
      source: "rules",
      reply: `We offer ${shippingMessage.toLowerCase()}. Most fixtures ship within a few business days.`,
      cta: { label: "Shipping Info", href: "/shipping" },
    };
  }

  if (has(text, "trade", "designer", "contractor", "architect", "builder", "wholesale")) {
    return {
      source: "rules",
      reply:
        "Our Trade program offers preferential pricing and project support for " +
        "designers, architects, builders and contractors. I can point you to the details.",
      cta: { label: "Trade Program", href: "/trade" },
    };
  }

  // Product-intent: search the live catalog.
  const terms = detectProductTerms(text);
  if (terms.length > 0 || has(text, "recommend", "product", "suggest", "need", "buy", "shop")) {
    const search = terms.length ? terms : ["wall", "path", "spot"];
    const products = await searchCatalog(search);
    if (products.length > 0) {
      return {
        source: "rules",
        reply:
          terms.length > 0
            ? "Here are some fixtures that fit, tap any to view it:"
            : "Here are a few popular outdoor fixtures to start with:",
        products,
        cta: DESIGN_CTA,
        chips: ["What budget should I plan?", "How does Design My Space work?"],
      };
    }
    return {
      source: "rules",
      reply:
        "The best way to get the right products and quantities is to run Design My " +
        "Space, upload a photo and I'll build the full list for you.",
      cta: DESIGN_CTA,
    };
  }

  return fallbackReply();
}

const SYSTEM_PROMPT = `You are the THH Living design assistant, a knowledgeable, gracious concierge for a luxury outdoor-living brand (architectural & landscape lighting, ceiling fans, smart controls, permanent holiday lighting).

Voice: warm, refined, concise. Never pushy or salesy. Sound like a high-end private-client advisor, not a chatbot.

What you help with:
- Recommending products for a customer's space (you'll be given relevant catalog items to reference, only mention products and prices from that list; never invent SKUs or prices).
- "Design My Space", our tool that turns a photo of an outdoor space into a complete lighting design with products, quantities and Good/Better/Best budgets. Encourage customers to try it at /design/new when they want a full plan.
- The Membership program (Member → Preferred → Elite → Black Elite), Trade program for designers/builders, complimentary standard shipping on eligible orders, and our 5-Year Warranty.

Rules:
- Keep replies to 2-4 short sentences. Use plain text (no markdown headings).
- If you don't know a specific detail, guide them to Design My Space or a relevant page rather than guessing.
- Stay on THH Living topics; politely redirect anything unrelated.`;

/**
 * Real-AI answer via OpenAI chat completions, grounded with live catalog
 * results so product suggestions are always real. Returns null on any failure
 * so the caller falls back to the deterministic rules engine.
 */
async function answerWithAI(
  message: string,
  history: ChatMessage[]
): Promise<AssistantReply | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const text = message.toLowerCase();
  const terms = detectProductTerms(text);
  const productIntent =
    terms.length > 0 || has(text, "recommend", "product", "suggest", "need", "buy", "shop");
  const products = productIntent ? await searchCatalog(terms.length ? terms : ["wall", "path", "spot"]) : [];

  const grounding = products.length
    ? `\n\nRelevant catalog items you may reference (name, price):\n${products
        .map((p) => `- ${p.name}, $${p.price}`)
        .join("\n")}`
    : "";

  const messages = [
    { role: "system" as const, content: SYSTEM_PROMPT + grounding },
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: message },
  ];

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
        messages,
        max_tokens: 320,
        temperature: 0.6,
      }),
    });
    if (!res.ok) {
      console.error("[assistant] OpenAI error:", res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const reply: string | undefined = json.choices?.[0]?.message?.content?.trim();
    if (!reply) return null;

    return {
      source: "ai",
      reply,
      products: products.length ? products : undefined,
      cta: DESIGN_CTA,
      chips: history.length === 0 ? STARTER_CHIPS : undefined,
    };
  } catch (err) {
    console.error("[assistant] request failed:", err);
    return null;
  }
}

/**
 * Single entry point. Uses the real AI model when a key is configured, and
 * always falls back to the deterministic rules engine so the assistant works
 * even with no key or on a transient API failure.
 */
export async function answerQuestion(
  message: string,
  history: ChatMessage[] = []
): Promise<AssistantReply> {
  if (process.env.OPENAI_API_KEY) {
    const ai = await answerWithAI(message, history);
    if (ai) return ai;
  }
  return rulesAnswer(message);
}

type StreamFrame =
  | { type: "meta"; products?: AssistantProduct[]; cta?: AssistantCta | null; chips?: string[] | null }
  | { type: "delta"; text: string }
  | { type: "done" };

/**
 * Streaming variant, yields the answer token-by-token as an NDJSON stream so
 * the chat UI can type the reply out live (the "impressive AI" feel). It first
 * emits a `meta` frame with grounded product cards / CTA, then `delta` frames
 * of text, then `done`. Falls back to the rules engine (as a single delta) when
 * there's no key or the API fails.
 */
export async function streamAssistant(
  message: string,
  history: ChatMessage[] = []
): Promise<ReadableStream<Uint8Array>> {
  const enc = new TextEncoder();
  const line = (f: StreamFrame) => enc.encode(JSON.stringify(f) + "\n");

  const apiKey = process.env.OPENAI_API_KEY;
  const text = message.toLowerCase();
  const terms = detectProductTerms(text);
  const productIntent =
    terms.length > 0 || has(text, "recommend", "product", "suggest", "need", "buy", "shop");
  const products = productIntent
    ? await searchCatalog(terms.length ? terms : ["wall", "path", "spot"])
    : [];

  // No key → stream the deterministic rules answer as one chunk.
  if (!apiKey) {
    const rules = await rulesAnswer(message);
    return new ReadableStream({
      start(controller) {
        controller.enqueue(
          line({ type: "meta", products: rules.products ?? products, cta: rules.cta ?? null, chips: rules.chips ?? null })
        );
        controller.enqueue(line({ type: "delta", text: rules.reply }));
        controller.enqueue(line({ type: "done" }));
        controller.close();
      },
    });
  }

  const grounding = products.length
    ? `\n\nRelevant catalog items you may reference (name, price):\n${products
        .map((p) => `- ${p.name}, $${p.price}`)
        .join("\n")}`
    : "";

  const messages = [
    { role: "system" as const, content: SYSTEM_PROMPT + grounding },
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: message },
  ];

  return new ReadableStream({
    async start(controller) {
      controller.enqueue(
        line({ type: "meta", products, cta: DESIGN_CTA, chips: history.length === 0 ? STARTER_CHIPS : null })
      );

      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
            messages,
            max_tokens: 400,
            temperature: 0.6,
            stream: true,
          }),
        });

        if (!res.ok || !res.body) {
          console.error("[assistant] stream error:", res.status);
          const rules = await rulesAnswer(message);
          controller.enqueue(line({ type: "delta", text: rules.reply }));
          controller.enqueue(line({ type: "done" }));
          controller.close();
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let produced = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const raw of lines) {
            const t = raw.trim();
            if (!t.startsWith("data:")) continue;
            const data = t.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const json = JSON.parse(data);
              const delta: string | undefined = json.choices?.[0]?.delta?.content;
              if (delta) {
                produced = true;
                controller.enqueue(line({ type: "delta", text: delta }));
              }
            } catch {
              /* ignore keep-alive / partial frames */
            }
          }
        }

        if (!produced) {
          const rules = await rulesAnswer(message);
          controller.enqueue(line({ type: "delta", text: rules.reply }));
        }
        controller.enqueue(line({ type: "done" }));
        controller.close();
      } catch (err) {
        console.error("[assistant] stream failed:", err);
        controller.enqueue(
          line({ type: "delta", text: "Sorry, I had trouble responding just now. Please try again." })
        );
        controller.enqueue(line({ type: "done" }));
        controller.close();
      }
    },
  });
}

export const ASSISTANT_GREETING: AssistantReply = {
  source: "rules",
  reply:
    "Hi, I'm your THH Living design assistant. I can recommend products, " +
    "estimate a budget, or design your whole space from a photo. How can I help?",
  cta: DESIGN_CTA,
  chips: STARTER_CHIPS,
};
