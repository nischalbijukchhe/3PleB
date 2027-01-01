"use client";

import type { ContentBlock } from "@/lib/blocks";
import { normalizeVideoUrl } from "@/lib/blocks";

type MediaOption = { id: string; name: string };
type ReusableOption = { id: string; name: string; blocks: ContentBlock[] };

const BLOCK_TYPES: ContentBlock["type"][] = [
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
];

export function BlockEditor({
  blocks,
  onChange,
  media,
  reusable,
  allowColumns = true,
}: {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  media: MediaOption[];
  reusable: ReusableOption[];
  allowColumns?: boolean;
}) {
  function update(index: number, block: ContentBlock) {
    onChange(blocks.map((item, i) => (i === index ? block : item)));
  }

  return (
    <div className="stack">
      <div className="toolbar">
        {BLOCK_TYPES.filter((type) => allowColumns || type !== "columns").map((type) => (
          <button key={type} type="button" className="button secondary" onClick={() => onChange([...blocks, emptyBlock(type)])}>
            Add {type}
          </button>
        ))}
        {reusable.map((item) => (
          <button
            key={item.id}
            type="button"
            className="button secondary"
            onClick={() => onChange([...blocks, { type: "reusable", reusableId: item.id, name: item.name, blocks: item.blocks }])}
          >
            Insert {item.name}
          </button>
        ))}
      </div>
      {blocks.map((block, index) => (
        <div className="card stack" key={index}>
          <strong>{block.type === "reusable" ? `Reusable: ${block.name}` : block.type}</strong>
          <BlockFields block={block} media={media} reusable={reusable} onChange={(next) => update(index, next)} />
          <div className="toolbar">
            <button type="button" className="button secondary" onClick={() => onChange(move(blocks, index, -1))}>Move up</button>
            <button type="button" className="button secondary" onClick={() => onChange(move(blocks, index, 1))}>Move down</button>
            <button type="button" className="button secondary" onClick={() => onChange(blocks.filter((_, i) => i !== index))}>Remove block</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function BlockFields({
  block,
  media,
  reusable,
  onChange,
}: {
  block: ContentBlock;
  media: MediaOption[];
  reusable: ReusableOption[];
  onChange: (block: ContentBlock) => void;
}) {
  if (block.type === "heading") {
    return (
      <>
        <label>Level
          <select value={block.level} onChange={(event) => onChange({ ...block, level: event.target.value === "3" ? 3 : 2 })}>
            <option value="2">Heading</option>
            <option value="3">Subheading</option>
          </select>
        </label>
        <label>Text<input value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} /></label>
      </>
    );
  }
  if (block.type === "paragraph") {
    return <label>Paragraph<textarea value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} /></label>;
  }
  if (block.type === "list") {
    return (
      <>
        <label style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
          <input type="checkbox" checked={block.ordered} onChange={(event) => onChange({ ...block, ordered: event.target.checked })} />
          <span>Numbered list</span>
        </label>
        <label>Items, one per line<textarea value={block.items.join("\n")} onChange={(event) => onChange({ ...block, items: event.target.value.split("\n") })} /></label>
      </>
    );
  }
  if (block.type === "quote") {
    return (
      <>
        <label>Quote<textarea value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} /></label>
        <label>Citation<input value={block.cite || ""} onChange={(event) => onChange({ ...block, cite: event.target.value })} /></label>
      </>
    );
  }
  if (block.type === "image") {
    return (
      <>
        <label>Image
          <select value={block.mediaId} onChange={(event) => onChange({ ...block, mediaId: event.target.value })}>
            <option value="">Choose an image</option>
            {media.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        {block.mediaId ? <img className="media-thumb" src={`/media/${block.mediaId}?size=thumb`} alt={block.alt || "Selected image"} /> : null}
        <label>Alt text<input value={block.alt} onChange={(event) => onChange({ ...block, alt: event.target.value })} /></label>
      </>
    );
  }
  if (block.type === "link" || block.type === "button") {
    return (
      <>
        <label>Label<input value={block.label} onChange={(event) => onChange({ ...block, label: event.target.value })} /></label>
        <label>Link<input value={block.href} onChange={(event) => onChange({ ...block, href: event.target.value })} /></label>
      </>
    );
  }
  if (block.type === "table") {
    return <TableFields headers={block.headers} rows={block.rows} onChange={(headers, rows) => onChange({ ...block, headers, rows })} />;
  }
  if (block.type === "callout") {
    return (
      <>
        <label>Title<input value={block.title} onChange={(event) => onChange({ ...block, title: event.target.value })} /></label>
        <label>Text<textarea value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} /></label>
      </>
    );
  }
  if (block.type === "cta") {
    return (
      <>
        <label>Title<input value={block.title} onChange={(event) => onChange({ ...block, title: event.target.value })} /></label>
        <label>Text<textarea value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} /></label>
        <label>Button label<input value={block.label} onChange={(event) => onChange({ ...block, label: event.target.value })} /></label>
        <label>Button link<input value={block.href} onChange={(event) => onChange({ ...block, href: event.target.value })} /></label>
      </>
    );
  }
  if (block.type === "video") {
    return (
      <label>YouTube or Vimeo URL
        <input value={block.url} onChange={(event) => onChange({ ...block, url: event.target.value })} onBlur={(event) => onChange({ ...block, url: normalizeVideoUrl(event.target.value) || event.target.value })} />
      </label>
    );
  }
  if (block.type === "columns") {
    return (
      <div className="two-col">
        <div>
          <p>Left column</p>
          <BlockEditor blocks={block.left} onChange={(left) => onChange({ ...block, left })} media={media} reusable={reusable} allowColumns={false} />
        </div>
        <div>
          <p>Right column</p>
          <BlockEditor blocks={block.right} onChange={(right) => onChange({ ...block, right })} media={media} reusable={reusable} allowColumns={false} />
        </div>
      </div>
    );
  }
  if (block.type === "reusable") {
    return <p className="muted">This inserts the saved block “{block.name}”. Edit the saved block separately if the shared content should change.</p>;
  }
  return null;
}

export function TableFields({
  headers,
  rows,
  onChange,
}: {
  headers: string[];
  rows: string[][];
  onChange: (headers: string[], rows: string[][]) => void;
}) {
  return (
    <>
      <label>Column headings, separated by |
        <input value={headers.join(" | ")} onChange={(event) => onChange(splitRow(event.target.value), rows)} />
      </label>
      <label>Rows, one per line, cells separated by |
        <textarea value={rows.map((row) => row.join(" | ")).join("\n")} onChange={(event) => onChange(headers, event.target.value.split("\n").filter(Boolean).map(splitRow))} />
      </label>
    </>
  );
}

function splitRow(value: string) {
  return value.split("|").map((cell) => cell.trim());
}

function move(blocks: ContentBlock[], index: number, direction: number) {
  const next = [...blocks];
  const target = index + direction;
  if (target < 0 || target >= next.length) return blocks;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function emptyBlock(type: ContentBlock["type"]): ContentBlock {
  if (type === "heading") return { type, level: 2, text: "" };
  if (type === "paragraph") return { type, text: "" };
  if (type === "list") return { type, ordered: false, items: [""] };
  if (type === "quote") return { type, text: "" };
  if (type === "image") return { type, mediaId: "", alt: "" };
  if (type === "link" || type === "button") return { type, href: "/contact", label: "Continue" };
  if (type === "table") return { type, headers: ["Column"], rows: [["Value"]] };
  if (type === "callout") return { type, title: "", text: "" };
  if (type === "columns") return { type, left: [{ type: "paragraph", text: "" }], right: [{ type: "paragraph", text: "" }] };
  if (type === "video") return { type, url: "" };
  if (type === "cta") return { type, title: "", text: "", label: "Contact", href: "/contact" };
  return { type: "paragraph", text: "" };
}
