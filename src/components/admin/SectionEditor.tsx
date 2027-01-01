"use client";

import { useState } from "react";
import type { ContentBlock } from "@/lib/blocks";
import { SECTION_TYPES } from "@/lib/blocks";
import { BlockEditor, TableFields } from "./BlockEditor";

type Section = { type: string; visible: boolean; config: Record<string, unknown> };
type MediaOption = { id: string; name: string };
type ReusableOption = { id: string; name: string; blocks: ContentBlock[] };

export function SectionEditor({
  initial,
  media,
  reusable,
}: {
  initial: Section[];
  media: MediaOption[];
  reusable: ReusableOption[];
}) {
  const [sections, setSections] = useState<Section[]>(initial);
  const [preview, setPreview] = useState<"desktop" | "mobile">("desktop");

  function updateConfig(index: number, key: string, value: unknown) {
    setSections((current) =>
      current.map((section, i) => (i === index ? { ...section, config: { ...section.config, [key]: value } } : section)),
    );
  }

  return (
    <div className="stack">
      <input type="hidden" name="sections" value={JSON.stringify(sections)} />
      <div className="toolbar">
        {SECTION_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            className="button secondary"
            onClick={() => setSections((current) => [...current, { type, visible: true, config: defaultConfig(type) }])}
          >
            Add {type}
          </button>
        ))}
        <button type="button" className="button secondary" onClick={() => setPreview("desktop")}>Desktop preview</button>
        <button type="button" className="button secondary" onClick={() => setPreview("mobile")}>Mobile preview</button>
      </div>
      {sections.map((section, index) => (
        <div className="card stack" key={index}>
          <strong>{section.type}</strong>
          <label style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={section.visible}
              onChange={(event) =>
                setSections((current) => current.map((item, i) => (i === index ? { ...item, visible: event.target.checked } : item)))
              }
            />
            <span>Visible</span>
          </label>
          <SectionFields section={section} media={media} reusable={reusable} onChange={(config) => setSections((current) => current.map((item, i) => (i === index ? { ...item, config } : item)))} updateConfig={(key, value) => updateConfig(index, key, value)} />
          <button type="button" className="button secondary" onClick={() => setSections((current) => current.filter((_, i) => i !== index))}>Remove section</button>
        </div>
      ))}
      <div className={`preview-frame ${preview === "mobile" ? "mobile" : ""}`} data-preview={preview}>
        <div style={{ padding: 16 }}>
          <p className="muted">{preview === "mobile" ? "Mobile preview" : "Desktop preview"}</p>
          {sections.filter((section) => section.visible).map((section, index) => (
            <PreviewSection key={index} section={section} />
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionFields({
  section,
  media,
  reusable,
  onChange,
  updateConfig,
}: {
  section: Section;
  media: MediaOption[];
  reusable: ReusableOption[];
  onChange: (config: Record<string, unknown>) => void;
  updateConfig: (key: string, value: unknown) => void;
}) {
  if (section.type === "rich") {
    return <BlockEditor blocks={asBlocks(section.config.blocks)} onChange={(blocks) => onChange({ ...section.config, blocks })} media={media} reusable={reusable} />;
  }
  if (section.type === "table") {
    return (
      <>
        <label>Title<input value={String(section.config.title || "")} onChange={(event) => updateConfig("title", event.target.value)} /></label>
        <TableFields
          headers={Array.isArray(section.config.headers) ? section.config.headers.map(String) : ["Column"]}
          rows={Array.isArray(section.config.rows) ? (section.config.rows as string[][]) : [["Value"]]}
          onChange={(headers, rows) => onChange({ ...section.config, headers, rows })}
        />
      </>
    );
  }
  if (section.type === "video") {
    return (
      <>
        <label>Title<input value={String(section.config.title || "")} onChange={(event) => updateConfig("title", event.target.value)} /></label>
        <label>YouTube or Vimeo URL<input value={String(section.config.url || "")} onChange={(event) => updateConfig("url", event.target.value)} /></label>
      </>
    );
  }
  if (section.type === "columns") {
    return (
      <div className="two-col">
        <div>
          <p>Left column</p>
          <BlockEditor blocks={asBlocks(section.config.left)} onChange={(left) => onChange({ ...section.config, left })} media={media} reusable={reusable} allowColumns={false} />
        </div>
        <div>
          <p>Right column</p>
          <BlockEditor blocks={asBlocks(section.config.right)} onChange={(right) => onChange({ ...section.config, right })} media={media} reusable={reusable} allowColumns={false} />
        </div>
      </div>
    );
  }
  return (
    <>
      {section.type === "hero" ? (
        <label>Eyebrow<input value={String(section.config.eyebrow || "")} onChange={(event) => updateConfig("eyebrow", event.target.value)} /></label>
      ) : null}
      <label>Title<input value={String(section.config.title || "")} onChange={(event) => updateConfig("title", event.target.value)} /></label>
      {section.type !== "features" ? (
        <label>Text<textarea value={String(section.config.text || "")} onChange={(event) => updateConfig("text", event.target.value)} /></label>
      ) : null}
      {section.type === "hero" || section.type === "cta" ? (
        <>
          <label>Button label<input value={String(section.config.primaryLabel || section.config.label || "")} onChange={(event) => updateConfig(section.type === "cta" ? "label" : "primaryLabel", event.target.value)} /></label>
          <label>Button link<input value={String(section.config.primaryHref || section.config.href || "")} onChange={(event) => updateConfig(section.type === "cta" ? "href" : "primaryHref", event.target.value)} /></label>
        </>
      ) : null}
      {section.type === "features" ? (
        <label>
          Items, one per line as Title | Text
          <textarea
            value={featureText(section.config.items)}
            onChange={(event) => updateConfig("items", parseFeatures(event.target.value))}
          />
        </label>
      ) : null}
    </>
  );
}

function PreviewSection({ section }: { section: Section }) {
  if (section.type === "rich") return <PreviewBlocks blocks={asBlocks(section.config.blocks)} />;
  if (section.type === "columns") {
    return (
      <div className="two-col">
        <PreviewBlocks blocks={asBlocks(section.config.left)} />
        <PreviewBlocks blocks={asBlocks(section.config.right)} />
      </div>
    );
  }
  if (section.type === "table") {
    const headers = Array.isArray(section.config.headers) ? section.config.headers.map(String) : [];
    const rows = Array.isArray(section.config.rows) ? (section.config.rows as string[][]) : [];
    return (
      <table className="table">
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
      </table>
    );
  }
  if (section.type === "video") return <p>Video: {String(section.config.url || "No URL")}</p>;
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="eyebrow">{section.type}</div>
      <strong>{String(section.config.title || "Section")}</strong>
      <p>{String(section.config.text || "")}</p>
    </div>
  );
}

function PreviewBlocks({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="stack">
      {blocks.map((block, index) => {
        if (block.type === "heading") return <strong key={index}>{block.text}</strong>;
        if (block.type === "paragraph" || block.type === "quote") return <p key={index}>{block.text}</p>;
        if (block.type === "list") return <ul key={index}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
        if (block.type === "image") return block.mediaId ? <img key={index} src={`/media/${block.mediaId}`} alt={block.alt} /> : null;
        if (block.type === "table") {
          return (
            <table className="table" key={index}>
              <thead><tr>{block.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
              <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
            </table>
          );
        }
        if (block.type === "columns") {
          return (
            <div className="two-col" key={index}>
              <PreviewBlocks blocks={block.left} />
              <PreviewBlocks blocks={block.right} />
            </div>
          );
        }
        if (block.type === "video") return <p key={index}>Video: {block.url || "No URL"}</p>;
        if (block.type === "reusable") return <PreviewBlocks key={index} blocks={block.blocks} />;
        if (block.type === "callout" || block.type === "cta") return <p key={index}><strong>{block.title}</strong> {block.text}</p>;
        if (block.type === "link" || block.type === "button") return <p key={index}>{block.label}</p>;
        return null;
      })}
    </div>
  );
}

function defaultConfig(type: string) {
  if (type === "hero") return { eyebrow: "Purpleclone", title: "New section", text: "", primaryLabel: "Contact", primaryHref: "/contact" };
  if (type === "features") return { title: "Features", items: [{ title: "Item", text: "Describe this item." }] };
  if (type === "rich") return { blocks: [{ type: "paragraph", text: "Write the page content." }] };
  if (type === "cta") return { title: "Call to action", text: "", label: "Contact", href: "/contact" };
  if (type === "table") return { title: "Table", headers: ["Column"], rows: [["Value"]] };
  if (type === "video") return { title: "Video", url: "" };
  if (type === "columns") return { title: "Two columns", left: [{ type: "paragraph", text: "" }], right: [{ type: "paragraph", text: "" }] };
  return { title: "Callout", text: "" };
}

function asBlocks(value: unknown): ContentBlock[] {
  return Array.isArray(value) ? (value as ContentBlock[]) : [];
}

function featureText(items: unknown) {
  if (!Array.isArray(items)) return "";
  return items.map((item) => `${item.title || ""} | ${item.text || ""}`).join("\n");
}

function parseFeatures(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [title, ...rest] = line.split("|");
    return { title: title.trim(), text: rest.join("|").trim() };
  });
}
