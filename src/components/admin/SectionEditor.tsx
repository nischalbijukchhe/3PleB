"use client";

import { useMemo, useState } from "react";
import type { ContentBlock } from "@/lib/blocks";
import { SECTION_TYPES } from "@/lib/blocks";
import { PageSections } from "@/components/site/Blocks";
import { BlockEditor, TableFields } from "./BlockEditor";

type Section = { type: string; visible: boolean; config: Record<string, unknown> };
type MediaOption = { id: string; name: string };
type ReusableOption = { id: string; name: string; blocks: ContentBlock[] };

const LABELS: Record<string, string> = {
  hero: "Hero",
  rich: "Text and media",
  features: "Feature cards",
  callout: "Callout",
  cta: "Call to action",
  table: "Table",
  video: "Video",
  columns: "Two columns",
};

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
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState<"desktop" | "mobile">("desktop");
  const current = sections[selected];
  const visibleSections = useMemo(() => sections.filter((section) => section.visible), [sections]);

  function updateSection(index: number, patch: Partial<Section>) {
    setSections((items) => items.map((section, i) => (i === index ? { ...section, ...patch } : section)));
  }

  function updateConfig(key: string, value: unknown) {
    if (!current) return;
    updateSection(selected, { config: { ...current.config, [key]: value } });
  }

  function move(direction: number) {
    const target = selected + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[selected], next[target]] = [next[target], next[selected]];
    setSections(next);
    setSelected(target);
  }

  return (
    <div className="stack">
      <input type="hidden" name="sections" value={JSON.stringify(sections)} />
      <div className="editor-layout">
        <div className="stack">
          <div className="card stack">
            <strong>Page sections</strong>
            <p className="muted">Add a brand section, then edit it. Typography, colors, and buttons stay locked to the Purpleclone styles.</p>
            <div className="toolbar">
              {SECTION_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setSections((items) => [...items, { type, visible: true, config: defaultConfig(type) }]);
                    setSelected(sections.length);
                  }}
                >
                  Add {LABELS[type]}
                </button>
              ))}
            </div>
            <div className="section-list">
              {sections.map((section, index) => (
                <button
                  key={`${section.type}-${index}`}
                  type="button"
                  className={`button ${selected === index ? "" : "secondary"}`}
                  onClick={() => setSelected(index)}
                >
                  <span>{index + 1}. {LABELS[section.type] || section.type}</span>
                  <span>{section.visible ? "Visible" : "Hidden"}</span>
                </button>
              ))}
            </div>
          </div>
          {current ? (
            <div className="card stack">
              <strong>Edit {LABELS[current.type] || current.type}</strong>
              <label style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
                <input type="checkbox" checked={current.visible} onChange={(event) => updateSection(selected, { visible: event.target.checked })} />
                <span>Show this section on the page</span>
              </label>
              <SectionFields
                section={current}
                media={media}
                reusable={reusable}
                onChange={(config) => updateSection(selected, { config })}
                updateConfig={updateConfig}
              />
              <div className="toolbar">
                <button type="button" className="button secondary" onClick={() => move(-1)}>Move up</button>
                <button type="button" className="button secondary" onClick={() => move(1)}>Move down</button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setSections((items) => items.filter((_, index) => index !== selected));
                    setSelected((index) => Math.max(0, index - 1));
                  }}
                >
                  Remove section
                </button>
              </div>
            </div>
          ) : (
            <p className="notice">Add a section to start the page.</p>
          )}
        </div>
        <div className="editor-preview stack">
          <div className="toolbar">
            <button type="button" className={`button ${preview === "desktop" ? "" : "secondary"}`} onClick={() => setPreview("desktop")}>Desktop layout</button>
            <button type="button" className={`button ${preview === "mobile" ? "" : "secondary"}`} onClick={() => setPreview("mobile")}>Mobile layout</button>
          </div>
          <div className={`preview-frame ${preview === "mobile" ? "mobile" : ""}`} data-preview={preview}>
            <header className="site-header">
              <div className="wrap bar">
                <span className="brand">Purpleclone</span>
                <nav className="nav"><span>Company</span><span>Platform</span><span>Solutions</span></nav>
              </div>
            </header>
            <PageSections sections={visibleSections} />
            <footer className="site-footer">
              <div className="wrap">
                <div className="brand">Purpleclone</div>
                <p>Clone the vision, Power the Future.</p>
              </div>
            </footer>
          </div>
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
      <div className="stack">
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
      {section.type === "hero" ? (
        <>
          <label>Primary button label<input value={String(section.config.primaryLabel || "")} onChange={(event) => updateConfig("primaryLabel", event.target.value)} /></label>
          <label>Primary button link<input value={String(section.config.primaryHref || "")} onChange={(event) => updateConfig("primaryHref", event.target.value)} /></label>
          <label>Secondary button label<input value={String(section.config.secondaryLabel || "")} onChange={(event) => updateConfig("secondaryLabel", event.target.value)} /></label>
          <label>Secondary button link<input value={String(section.config.secondaryHref || "")} onChange={(event) => updateConfig("secondaryHref", event.target.value)} /></label>
        </>
      ) : null}
      {section.type === "cta" ? (
        <>
          <label>Button label<input value={String(section.config.label || "")} onChange={(event) => updateConfig("label", event.target.value)} /></label>
          <label>Button link<input value={String(section.config.href || "")} onChange={(event) => updateConfig("href", event.target.value)} /></label>
        </>
      ) : null}
      {section.type === "features" ? (
        <label>
          Items, one per line as Title | Text
          <textarea value={featureText(section.config.items)} onChange={(event) => updateConfig("items", parseFeatures(event.target.value))} />
        </label>
      ) : null}
    </>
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
