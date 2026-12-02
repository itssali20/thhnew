import "server-only";
import path from "path";
import { readFile } from "fs/promises";
import { storeUpload } from "@/lib/upload";

/**
 * Phase 2, real photo relighting via OpenAI gpt-image-1 (image edits).
 *
 * Takes the customer's own photo and the chosen design direction, asks the
 * model to relight that exact scene at night in the selected lighting style
 * (preserving the architecture and camera), then persists the result and
 * returns its URL. Returns null on any failure so the caller can fall back to
 * the deterministic CSS simulation.
 */

const OPENAI_EDITS_URL = "https://api.openai.com/v1/images/edits";

/** Per-direction lighting brief. The shared preamble locks the structure so the
 *  model only changes the lighting, never the house. Paired with
 *  `input_fidelity: "high"` on the request, which is what actually forces the
 *  model to preserve the exact building, hardscape and camera, only relighting
 *  the scene rather than reimagining it. */
const PREAMBLE =
  "This is a real photograph of a customer's outdoor space. Reproduce it EXACTLY as a " +
  "professional nighttime real-estate photograph, same building, same walls, roof, " +
  "windows, doors, driveway, plants, trees and camera angle, pixel-for-pixel where " +
  "possible. Do NOT redesign, move, add or remove any structure, furniture or plant. " +
  "The ONLY change: turn it to evening/dusk and add realistic outdoor light fixtures " +
  "and their glow. Add physically plausible fixtures (wall sconces mounted on the walls, " +
  "in-ground path lights along walkways, uplight spotlights at the base of trees and " +
  "columns, step lights on stairs) and render the warm pools of light they cast, with " +
  "natural falloff, soft shadows and gentle bloom. Keep it photorealistic and restrained, " +
  "no cartoon glow, no colored haze in the sky, no lens flare. ";

const DIRECTION_PROMPTS: Record<string, string> = {
  "luxury-modern":
    PREAMBLE +
    "Colour temperature: warm 2700K white only. Crisp linear wall-wash grazing the façade, " +
    "discreet recessed path lights, subtle tree uplighting. Elegant, restrained, architectural, " +
    "with clean shadow lines. No coloured light anywhere.",
  "warm-white-premium":
    PREAMBLE +
    "Colour temperature: inviting layered 3000K warm white throughout. Path lights, soft tree " +
    "uplighting, step lights and a warm ambient glow across every zone. Cozy, premium, " +
    "magazine-quality. No coloured light.",
  "smart-rgb":
    PREAMBLE +
    "Colour: a tasteful smart-RGB scene, saturated but elegant blue, purple, teal and magenta " +
    "accents washing the façade and landscape from colour-changing uplights and path lights, " +
    "over a warm-white base. Modern smart-home ambiance, still photorealistic, colour comes only " +
    "from the fixtures, never the sky.",
  "holiday-ready":
    PREAMBLE +
    "Add permanent festive holiday lighting traced neatly along the rooflines and eaves, warm " +
    "white with elegant red, green and gold accents, plus warm path lighting. Celebratory yet " +
    "tasteful and photorealistic.",
};

function promptFor(directionKey: string): string {
  return DIRECTION_PROMPTS[directionKey] ?? DIRECTION_PROMPTS["luxury-modern"];
}

function mimeFromPath(p: string): string {
  const ext = path.extname(p).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

/** Load the source photo bytes from a remote (Blob) URL or a local public path. */
async function loadPhoto(photoUrl: string): Promise<{ data: ArrayBuffer; type: string } | null> {
  try {
    if (/^https?:\/\//i.test(photoUrl)) {
      const res = await fetch(photoUrl);
      if (!res.ok) return null;
      const data = await res.arrayBuffer();
      const type = res.headers.get("content-type") || mimeFromPath(photoUrl);
      return { data, type };
    }
    // Local dev: a /uploads/... path under public.
    const abs = path.join(process.cwd(), "public", photoUrl.replace(/^\//, ""));
    const buf = await readFile(abs);
    const data = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    return { data, type: mimeFromPath(photoUrl) };
  } catch (err) {
    console.error("[ai-render] could not load source photo:", err);
    return null;
  }
}

export async function renderWithAI(
  photoUrl: string,
  directionKey: string
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const photo = await loadPhoto(photoUrl);
  if (!photo) return null;

  // gpt-image-1 accepts png/webp/jpg. HEIC isn't supported, bail to simulation.
  if (!["image/png", "image/webp", "image/jpeg"].includes(photo.type)) {
    console.warn("[ai-render] unsupported source type:", photo.type);
    return null;
  }

  const form = new FormData();
  form.append("model", "gpt-image-1");
  form.append("image", new Blob([photo.data], { type: photo.type }), "space.png");
  form.append("prompt", promptFor(directionKey));
  form.append("size", "1536x1024"); // landscape, suits outdoor scenes
  form.append("quality", process.env.OPENAI_IMAGE_QUALITY || "high");
  // Preserve the customer's actual building/scene instead of reimagining it,
  // this is the difference between "relit my house" and "a different house".
  form.append("input_fidelity", "high");
  form.append("n", "1");

  let json: { data?: { b64_json?: string }[] };
  try {
    const res = await fetch(OPENAI_EDITS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!res.ok) {
      console.error("[ai-render] OpenAI error:", res.status, await res.text());
      return null;
    }
    json = await res.json();
  } catch (err) {
    console.error("[ai-render] request failed:", err);
    return null;
  }

  const b64 = json.data?.[0]?.b64_json;
  if (!b64) return null;

  const out = Buffer.from(b64, "base64");
  const ab = out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
  const file = new File([ab], `render-${directionKey}.png`, { type: "image/png" });
  const stored = await storeUpload(file, `render-${Date.now()}`);
  return stored.ok ? stored.url : null;
}
