import "server-only";
import path from "path";
import { readFile } from "fs/promises";

/**
 * Space analysis (Step 5).
 *
 * When an OpenAI key is configured, `analyzeWithAI` sends the customer's actual
 * photo to a vision model and detects the real elements in it (walls, trees,
 * pool, driveway, existing lighting, …). Those detected elements drive the
 * lighting zones, which drive the product recommender and budget, so the whole
 * platform is genuinely photo-aware. With no key (or on any failure) it falls
 * back to a deterministic heuristic keyed off the space type, so the flow never
 * breaks. Both paths return the identical `SpaceAnalysis` contract.
 */

export type LightingZone = {
  name: string;
  description: string;
  /** Product categories this zone calls for, keys the recommender matches. */
  needs: string[];
};

export type SpaceAnalysis = {
  source: "heuristic" | "ai";
  summary: string;
  detectedElements: string[];
  zones: LightingZone[];
  opportunities: string[];
  /** What lighting (if any) already exists in the photo, AI path only. */
  existingLighting?: string | null;
};

export type AnalyzeInput = {
  spaceType: string | null;
  style: string | null;
  goals: string[];
  projectSize: string | null;
  photoUrls: string[];
};

// Typical physical elements present in each kind of space (heuristic fallback).
const SPACE_ELEMENTS: Record<string, string[]> = {
  Patio: ["Walls", "Seating area", "Steps", "Doors", "Overhead structure"],
  Backyard: ["Lawn", "Trees", "Fence", "Walkway", "Patio", "Plants"],
  Garden: ["Plants", "Trees", "Walkway", "Garden beds", "Borders"],
  Entryway: ["Front door", "Walls", "Steps", "Walkway", "Columns"],
  Driveway: ["Driveway", "Borders", "Garage", "Walls", "Trees"],
  "Front Yard": ["Lawn", "Walkway", "Trees", "Walls", "Garden beds"],
  "Pool Area": ["Pool", "Deck", "Walls", "Steps", "Seating area"],
  "Outdoor Kitchen": ["Counters", "Overhead structure", "Walls", "Seating area"],
  Pergola: ["Overhead structure", "Posts", "Seating area", "Plants"],
  Deck: ["Deck", "Steps", "Railings", "Seating area"],
  Balcony: ["Railings", "Walls", "Floor", "Seating area"],
  Terrace: ["Floor", "Walls", "Railings", "Plants", "Seating area"],
  "Exterior Wall": ["Walls", "Architectural features", "Windows", "Doors"],
};

const DEFAULT_ELEMENTS = ["Walls", "Walkway", "Plants", "Steps"];

// Zone blueprints keyed by a physical element. `needs` are matched in the
// recommender against the product catalog.
const ELEMENT_ZONES: Record<string, LightingZone> = {
  Walls: { name: "Architectural Walls", description: "Wash and graze the façade to sculpt depth after dark.", needs: ["wall"] },
  Walkway: { name: "Pathways", description: "Guide footsteps and define circulation with low path lighting.", needs: ["path"] },
  Trees: { name: "Trees & Canopy", description: "Uplight specimen trees for dramatic vertical interest.", needs: ["spot"] },
  Plants: { name: "Planting & Beds", description: "Accent foliage and garden beds with soft fill.", needs: ["garden", "spot"] },
  "Garden beds": { name: "Planting & Beds", description: "Accent foliage and garden beds with soft fill.", needs: ["garden", "spot"] },
  Steps: { name: "Steps & Grade Changes", description: "Illuminate every riser for safe, elegant transitions.", needs: ["step"] },
  Stairs: { name: "Steps & Grade Changes", description: "Illuminate every riser for safe, elegant transitions.", needs: ["step"] },
  Deck: { name: "Deck Surface", description: "Recessed and surface fixtures for ambience and safety.", needs: ["step", "garden"] },
  Pool: { name: "Pool Surround", description: "Frame the water with glare-free perimeter lighting.", needs: ["spot", "path"] },
  Fence: { name: "Fence & Boundary", description: "Graze fence lines and mark the property boundary.", needs: ["path", "spot"] },
  Garage: { name: "Garage & Approach", description: "Light the garage face and approach for arrival and security.", needs: ["wall", "spot"] },
  Windows: { name: "Window & Façade Accents", description: "Frame windows and architectural openings with accent light.", needs: ["wall"] },
  Doors: { name: "Entry Statement", description: "Balanced sconces to welcome and add curb appeal.", needs: ["wall"] },
  "Front door": { name: "Entry Statement", description: "Balanced sconces to welcome and add curb appeal.", needs: ["wall"] },
  Columns: { name: "Columns & Structure", description: "Uplight columns and structural lines for architectural drama.", needs: ["spot", "wall"] },
  Railings: { name: "Railings & Edges", description: "Integrated rail and edge lighting for decks and terraces.", needs: ["step"] },
  Pergola: { name: "Pergola & Overhead", description: "Layer lighting into the pergola for evening ambiance.", needs: ["wall", "garden"] },
  "Overhead structure": { name: "Overhead & Shade", description: "Layer lighting into pergolas and covered structures.", needs: ["wall", "garden"] },
  Driveway: { name: "Driveway Edges", description: "Mark the drive with rhythmic, durable fixtures.", needs: ["path", "spot"] },
  "Seating area": { name: "Living & Seating", description: "Warm, comfortable light over gathering and dining zones.", needs: ["wall", "garden"] },
};

// Goals can introduce zones the space elements wouldn't surface on their own.
const GOAL_ZONES: Record<string, LightingZone> = {
  "Security lighting": { name: "Security Coverage", description: "Bright, even coverage at vulnerable approaches and corners.", needs: ["flood", "spot", "wall"] },
  "Architectural lighting": { name: "Architectural Accents", description: "Graze textured surfaces and highlight structural lines.", needs: ["wall", "spot"] },
  "Pathway illumination": { name: "Pathway Network", description: "Continuous, comfortable light along all walking routes.", needs: ["path"] },
  "Pool ambiance": { name: "Pool Ambiance", description: "Warm, layered glow around the water's edge.", needs: ["spot", "garden"] },
  "Holiday lighting": { name: "Permanent Holiday System", description: "Year-round programmable roofline and eave lighting.", needs: ["holiday"] },
  "Smart home integration": { name: "Smart Control", description: "App- and voice-controlled scenes across every fixture.", needs: ["smart"] },
};

/** Canonical elements the AI is asked to detect (mirrors the spec's Step 5 list). */
const AI_DETECTABLE = [
  "Walls", "Trees", "Plants", "Walkway", "Stairs", "Pool", "Fence", "Pergola",
  "Garage", "Doors", "Windows", "Driveway", "Deck", "Seating area", "Columns",
  "Railings", "Garden beds", "Lawn",
] as const;

function uniqueZones(zones: LightingZone[]): LightingZone[] {
  const seen = new Set<string>();
  return zones.filter((z) => (seen.has(z.name) ? false : (seen.add(z.name), true)));
}

/** Build lighting zones from a set of detected/known elements plus the goals. */
function buildZones(elements: string[], goals: string[]): LightingZone[] {
  return uniqueZones([
    ...elements.map((el) => ELEMENT_ZONES[el]).filter(Boolean),
    ...goals.map((g) => GOAL_ZONES[g]).filter(Boolean),
  ]);
}

function summarize(spaceType: string | null, style: string | null, zones: LightingZone[], elementCount: number): string {
  const styleNote = style ? ` in a ${style.toLowerCase()} direction` : "";
  return (
    `We mapped ${zones.length} lighting zone${zones.length === 1 ? "" : "s"} across your ` +
    `${(spaceType ?? "outdoor space").toLowerCase()}${styleNote}, identifying ` +
    `${elementCount} key element${elementCount === 1 ? "" : "s"} to light for maximum impact.`
  );
}

function heuristicAnalysis(input: AnalyzeInput): SpaceAnalysis {
  const elements = SPACE_ELEMENTS[input.spaceType ?? ""] ?? DEFAULT_ELEMENTS;
  const zones = buildZones(elements, input.goals);
  return {
    source: "heuristic",
    summary: summarize(input.spaceType, input.style, zones, elements.length),
    detectedElements: elements,
    zones,
    opportunities: zones.map((z) => `${z.name}: ${z.description}`),
    existingLighting: null,
  };
}

/* ── AI vision path ─────────────────────────────────────────── */

const VISION_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-4o";

function mimeFromPath(p: string): string {
  const ext = path.extname(p.split("?")[0]).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".heic") return "image/heic";
  return "image/jpeg";
}

/** Turn a stored photo URL into a value usable as an OpenAI image_url. */
async function toImageUrl(photoUrl: string): Promise<string | null> {
  if (/^https?:\/\//i.test(photoUrl)) return photoUrl; // public (Blob) URL, model fetches it
  try {
    const abs = path.join(process.cwd(), "public", photoUrl.replace(/^\//, ""));
    const buf = await readFile(abs);
    const mime = mimeFromPath(photoUrl);
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch (err) {
    console.error("[analyzer] could not load local photo:", err);
    return null;
  }
}

/** Normalize a free-text element to a canonical key we have a zone for. */
function normalizeElement(raw: string): string | null {
  const s = raw.toLowerCase().trim();
  const table: [RegExp, string][] = [
    [/wall|facade|façade|siding|stucco/, "Walls"],
    [/tree|canopy|palm/, "Trees"],
    [/garden bed|flower bed|planter bed/, "Garden beds"],
    [/plant|shrub|hedge|foliage|bush/, "Plants"],
    [/walk|path|pathway|sidewalk/, "Walkway"],
    [/stair|step|riser/, "Stairs"],
    [/pool|spa|water feature/, "Pool"],
    [/fence|boundary|wall fence/, "Fence"],
    [/pergola|gazebo|arbor/, "Pergola"],
    [/overhead|covered|awning|roof structure/, "Overhead structure"],
    [/garage/, "Garage"],
    [/front door|entry door|entrance/, "Front door"],
    [/door/, "Doors"],
    [/window/, "Windows"],
    [/driveway/, "Driveway"],
    [/deck/, "Deck"],
    [/seat|patio furniture|dining|lounge|gathering/, "Seating area"],
    [/column|post|pillar/, "Columns"],
    [/rail/, "Railings"],
    [/lawn|grass|turf/, "Lawn"],
  ];
  for (const [re, key] of table) if (re.test(s)) return key;
  return null;
}

async function analyzeWithAI(input: AnalyzeInput): Promise<SpaceAnalysis | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  const photoUrl = input.photoUrls[0];
  if (!apiKey || !photoUrl) return null;

  const imageUrl = await toImageUrl(photoUrl);
  if (!imageUrl) return null;
  // HEIC can't be decoded by the vision model, fall back to heuristic.
  if (imageUrl.startsWith("data:image/heic")) return null;

  const system =
    "You are a master outdoor architectural and landscape lighting designer for a luxury brand. " +
    "You analyze a photo of a customer's outdoor space and identify the physical elements present " +
    "so we can design lighting for it. Be accurate to what is actually visible in the photo.";

  const user =
    `This is the customer's ${input.spaceType ?? "outdoor space"}. ` +
    (input.style ? `Desired style: ${input.style}. ` : "") +
    (input.goals.length ? `Their goals: ${input.goals.join(", ")}. ` : "") +
    `Analyze the photo and respond with STRICT JSON only, matching:\n` +
    `{"detectedElements": string[], "existingLighting": string, "summary": string}\n` +
    `- detectedElements: which of these are actually visible: ${AI_DETECTABLE.join(", ")}. ` +
    `Only include ones you can genuinely see.\n` +
    `- existingLighting: briefly describe any lighting already present, or "None visible".\n` +
    `- summary: one warm, professional sentence about the lighting opportunity in this space.`;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 500,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          {
            role: "user",
            content: [
              { type: "text", text: user },
              { type: "image_url", image_url: { url: imageUrl, detail: "low" } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      console.error("[analyzer] OpenAI vision error:", res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const content: string | undefined = json.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as {
      detectedElements?: string[];
      existingLighting?: string;
      summary?: string;
    };

    // Normalize + de-dupe detected elements to canonical keys we can light.
    const canonical = Array.from(
      new Set((parsed.detectedElements ?? []).map(normalizeElement).filter((x): x is string => !!x))
    );
    if (canonical.length === 0) return null; // nothing usable → heuristic

    const zones = buildZones(canonical, input.goals);
    if (zones.length === 0) return null;

    const summary =
      parsed.summary?.trim() ||
      summarize(input.spaceType, input.style, zones, canonical.length);

    return {
      source: "ai",
      summary,
      detectedElements: canonical,
      zones,
      opportunities: zones.map((z) => `${z.name}: ${z.description}`),
      existingLighting: parsed.existingLighting?.trim() || null,
    };
  } catch (err) {
    console.error("[analyzer] AI analysis failed:", err);
    return null;
  }
}

/**
 * Single entry point. Uses real AI vision on the customer's photo when a key is
 * configured; otherwise (or on any failure) the deterministic heuristic.
 */
export async function analyzeSpace(input: AnalyzeInput): Promise<SpaceAnalysis> {
  if (process.env.OPENAI_API_KEY && input.photoUrls[0]) {
    const ai = await analyzeWithAI(input);
    if (ai) return ai;
  }
  return heuristicAnalysis(input);
}
