"use client";

import { useState } from "react";

type Section = { type: string; visible: boolean; config: Record<string, unknown> };

const TYPES = ["hero", "rich", "features", "callout", "cta"];

export function SectionEditor({ initial }: { initial: Section[] }) {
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
        {TYPES.map((type) => (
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
          {section.type === "rich" ? (
            <label>
              Content
              <textarea
                value={blocksToText(section.config.blocks)}
                onChange={(event) => updateConfig(index, "blocks", textToBlocks(event.target.value))}
              />
            </label>
          ) : (
            <>
              {"eyebrow" in section.config || section.type === "hero" ? (
                <label>Eyebrow<input value={String(section.config.eyebrow || "")} onChange={(event) => updateConfig(index, "eyebrow", event.target.value)} /></label>
              ) : null}
              <label>Title<input value={String(section.config.title || "")} onChange={(event) => updateConfig(index, "title", event.target.value)} /></label>
              <label>Text<textarea value={String(section.config.text || "")} onChange={(event) => updateConfig(index, "text", event.target.value)} /></label>
              {section.type === "hero" || section.type === "cta" ? (
                <>
                  <label>Button label<input value={String(section.config.primaryLabel || section.config.label || "")} onChange={(event) => updateConfig(index, section.type === "cta" ? "label" : "primaryLabel", event.target.value)} /></label>
                  <label>Button link<input value={String(section.config.primaryHref || section.config.href || "")} onChange={(event) => updateConfig(index, section.type === "cta" ? "href" : "primaryHref", event.target.value)} /></label>
                </>
              ) : null}
              {section.type === "features" ? (
                <label>
                  Items, one per line as Title | Text
                  <textarea
                    value={featureText(section.config.items)}
                    onChange={(event) => updateConfig(index, "items", parseFeatures(event.target.value))}
                  />
                </label>
              ) : null}
            </>
          )}
          <button type="button" className="button secondary" onClick={() => setSections((current) => current.filter((_, i) => i !== index))}>Remove section</button>
        </div>
      ))}
      <div className={`preview-frame ${preview === "mobile" ? "mobile" : ""}`}>
        <div style={{ padding: 16 }}>
          {sections.filter((section) => section.visible).map((section, index) => (
            <div key={index} style={{ marginBottom: 12 }}>
              <div className="eyebrow">{section.type}</div>
              <strong>{String(section.config.title || "Section")}</strong>
              <p>{String(section.config.text || blocksToText(section.config.blocks))}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function defaultConfig(type: string) {
  if (type === "hero") return { eyebrow: "Purpleclone", title: "New section", text: "", primaryLabel: "Contact", primaryHref: "/contact" };
  if (type === "features") return { title: "Features", items: [{ title: "Item", text: "Describe this item." }] };
  if (type === "rich") return { blocks: [{ type: "paragraph", text: "Write the page content." }] };
  if (type === "cta") return { title: "Call to action", text: "", label: "Contact", href: "/contact" };
  return { title: "Callout", text: "" };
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

function blocksToText(blocks: unknown) {
  if (!Array.isArray(blocks)) return "";
  return blocks.map((block) => {
    if (block.type === "heading") return `${block.level === 3 ? "###" : "##"} ${block.text}`;
    if (block.type === "list") return (block.items || []).map((item: string) => `- ${item}`).join("\n");
    if (block.type === "quote") return `> ${block.text}`;
    return block.text || block.title || "";
  }).join("\n\n");
}

function textToBlocks(text: string) {
  return text.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean).map((chunk) => {
    if (chunk.startsWith("### ")) return { type: "heading", level: 3, text: chunk.slice(4) };
    if (chunk.startsWith("## ")) return { type: "heading", level: 2, text: chunk.slice(3) };
    if (chunk.startsWith("> ")) return { type: "quote", text: chunk.replace(/^>\s?/gm, "") };
    if (chunk.startsWith("- ")) return { type: "list", ordered: false, items: chunk.split("\n").map((line) => line.replace(/^- /, "").trim()) };
    return { type: "paragraph", text: chunk };
  });
}
