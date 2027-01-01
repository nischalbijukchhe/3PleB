export type ContentBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; text: string; cite?: string }
  | { type: "image"; mediaId: string; alt: string }
  | { type: "link"; href: string; label: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "button"; href: string; label: string }
  | { type: "callout"; title: string; text: string }
  | { type: "columns"; left: ContentBlock[]; right: ContentBlock[] }
  | { type: "video"; url: string }
  | { type: "cta"; title: string; text: string; label: string; href: string }
  | { type: "reusable"; reusableId: string; name: string; blocks: ContentBlock[] };

const BLOCK_TYPES = new Set([
  "heading",
  "paragraph",
  "list",
  "quote",
  "image",
  "link",
  "table",
  "button",
  "callout",
  "columns",
  "video",
  "cta",
  "reusable",
]);

export function isSafeHref(href: string) {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function normalizeVideoUrl(input: string) {
  const value = input.trim();
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return "";
    if (url.hostname === "youtu.be") {
      const id = url.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (url.hostname === "youtube.com" || url.hostname === "www.youtube.com") {
      if (url.pathname.startsWith("/embed/")) return `https://www.youtube.com/embed/${url.pathname.split("/")[2] || ""}`;
      const id = url.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (url.hostname === "vimeo.com" || url.hostname === "www.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : "";
    }
    if (url.hostname === "player.vimeo.com" && url.pathname.startsWith("/video/")) {
      return `https://player.vimeo.com/video/${url.pathname.split("/")[2] || ""}`;
    }
  } catch {
    return "";
  }
  return "";
}

export function isSafeVideo(url: string) {
  return Boolean(normalizeVideoUrl(url));
}

function cleanText(value: unknown, max = 4000) {
  return String(value ?? "")
    .replace(/[<>]/g, "")
    .slice(0, max);
}

export function sanitizeBlocks(value: unknown, depth = 0): ContentBlock[] {
  if (!Array.isArray(value) || depth > 2) return [];
  const blocks: ContentBlock[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || !("type" in item)) continue;
    const block = item as Record<string, unknown>;
    const type = String(block.type);
    if (!BLOCK_TYPES.has(type)) continue;
    if (type === "heading") blocks.push({ type, level: block.level === 3 ? 3 : 2, text: cleanText(block.text, 240) });
    else if (type === "paragraph") blocks.push({ type, text: cleanText(block.text) });
    else if (type === "quote") blocks.push({ type, text: cleanText(block.text), cite: cleanText(block.cite, 160) });
    else if (type === "list") {
      const items = Array.isArray(block.items) ? block.items.map((entry) => cleanText(entry, 400)).filter(Boolean) : [];
      blocks.push({ type, ordered: Boolean(block.ordered), items });
    } else if (type === "image") {
      blocks.push({ type, mediaId: cleanText(block.mediaId, 80), alt: cleanText(block.alt, 180) });
    } else if (type === "link" || type === "button") {
      const href = cleanText(block.href, 400);
      blocks.push({ type, href: isSafeHref(href) ? href : "", label: cleanText(block.label, 120) });
    } else if (type === "table") {
      const headers = Array.isArray(block.headers) ? block.headers.map((cell) => cleanText(cell, 120)) : [];
      const rows = Array.isArray(block.rows)
        ? block.rows.map((row) => (Array.isArray(row) ? row.map((cell) => cleanText(cell, 240)) : []))
        : [];
      blocks.push({ type, headers, rows });
    } else if (type === "callout") {
      blocks.push({ type, title: cleanText(block.title, 160), text: cleanText(block.text) });
    } else if (type === "cta") {
      const href = cleanText(block.href, 400);
      blocks.push({
        type,
        title: cleanText(block.title, 160),
        text: cleanText(block.text),
        label: cleanText(block.label, 80),
        href: isSafeHref(href) ? href : "/contact",
      });
    } else if (type === "video") {
      blocks.push({ type, url: normalizeVideoUrl(String(block.url ?? "")) });
    } else if (type === "columns") {
      blocks.push({
        type,
        left: sanitizeBlocks(block.left, depth + 1).filter((child) => child.type !== "columns"),
        right: sanitizeBlocks(block.right, depth + 1).filter((child) => child.type !== "columns"),
      });
    } else if (type === "reusable") {
      blocks.push({
        type,
        reusableId: cleanText(block.reusableId, 80),
        name: cleanText(block.name, 120),
        blocks: sanitizeBlocks(block.blocks, depth + 1),
      });
    }
  }
  return blocks;
}

export function parseBlocks(value: unknown): ContentBlock[] {
  return sanitizeBlocks(value);
}

export function blocksFromPlainText(text: string): ContentBlock[] {
  const chunks = text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
  return sanitizeBlocks(
    chunks.map((chunk) => {
      if (chunk.startsWith("### ")) return { type: "heading", level: 3, text: chunk.slice(4) };
      if (chunk.startsWith("## ")) return { type: "heading", level: 2, text: chunk.slice(3) };
      if (chunk.startsWith("> ")) return { type: "quote", text: chunk.replace(/^>\s?/gm, "") };
      if (chunk.startsWith("- ")) {
        return {
          type: "list",
          ordered: false,
          items: chunk.split("\n").map((line) => line.replace(/^- /, "").trim()).filter(Boolean),
        };
      }
      return { type: "paragraph", text: chunk };
    }),
  );
}

export function plainTextFromBlocks(blocks: ContentBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === "heading") return `${block.level === 3 ? "###" : "##"} ${block.text}`;
      if (block.type === "paragraph") return block.text;
      if (block.type === "quote") return `> ${block.text}`;
      if (block.type === "list") return block.items.map((item) => `- ${item}`).join("\n");
      if (block.type === "callout") return `${block.title}\n${block.text}`;
      if (block.type === "cta") return `${block.title}\n${block.text}`;
      if (block.type === "reusable") return plainTextFromBlocks(block.blocks);
      return "";
    })
    .filter(Boolean)
    .join("\n\n");
}

export function sanitizeSectionConfig(type: string, config: unknown) {
  const source = config && typeof config === "object" ? (config as Record<string, unknown>) : {};
  if (type === "rich") return { blocks: sanitizeBlocks(source.blocks) };
  if (type === "table") {
    const table = sanitizeBlocks([{ type: "table", headers: source.headers, rows: source.rows }])[0];
    return table && table.type === "table" ? { headers: table.headers, rows: table.rows, title: cleanText(source.title, 160) } : { headers: [], rows: [] };
  }
  if (type === "video") return { title: cleanText(source.title, 160), url: normalizeVideoUrl(String(source.url ?? "")) };
  if (type === "columns") {
    return {
      title: cleanText(source.title, 160),
      left: sanitizeBlocks(source.left).filter((block) => block.type !== "columns"),
      right: sanitizeBlocks(source.right).filter((block) => block.type !== "columns"),
    };
  }
  if (type === "features") {
    const items = Array.isArray(source.items)
      ? source.items.map((item) => {
          const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
          return { title: cleanText(row.title, 160), text: cleanText(row.text, 600) };
        })
      : [];
    return { title: cleanText(source.title, 160), items };
  }
  const href = (key: string) => {
    const value = cleanText(source[key], 400);
    return !value || isSafeHref(value) ? value : "";
  };
  return {
    eyebrow: cleanText(source.eyebrow, 80),
    title: cleanText(source.title, 180),
    text: cleanText(source.text),
    primaryLabel: cleanText(source.primaryLabel, 80),
    primaryHref: href("primaryHref"),
    secondaryLabel: cleanText(source.secondaryLabel, 80),
    secondaryHref: href("secondaryHref"),
    label: cleanText(source.label, 80),
    href: href("href"),
  };
}

export const SECTION_TYPES = ["hero", "rich", "features", "callout", "cta", "table", "video", "columns"] as const;
