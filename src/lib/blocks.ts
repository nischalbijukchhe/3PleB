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
  | { type: "cta"; title: string; text: string; label: string; href: string };

const ALLOWED_VIDEO = [/^https:\/\/(www\.)?youtube\.com\/embed\//, /^https:\/\/player\.vimeo\.com\/video\//];

export function isSafeHref(href: string) {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeVideo(url: string) {
  return ALLOWED_VIDEO.some((pattern) => pattern.test(url));
}

export function parseBlocks(value: unknown): ContentBlock[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item && typeof item === "object" && "type" in item) as ContentBlock[];
}

export function blocksFromPlainText(text: string): ContentBlock[] {
  const chunks = text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
  return chunks.map((chunk) => {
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
  });
}

export function plainTextFromBlocks(blocks: ContentBlock[]) {
  return blocks
    .map((block) => {
      if (block.type === "heading") return `${block.level === 3 ? "###" : "##"} ${block.text}`;
      if (block.type === "paragraph") return block.text;
      if (block.type === "quote") return `> ${block.text}`;
      if (block.type === "list") return block.items.map((item) => `- ${item}`).join("\n");
      if (block.type === "callout") return `${block.title}\n${block.text}`;
      if (block.type === "cta") return `${block.title}\n${block.text}`;
      return "";
    })
    .filter(Boolean)
    .join("\n\n");
}
