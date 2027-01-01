import { isSafeHref, isSafeVideo, parseBlocks, type ContentBlock } from "@/lib/blocks";

export function Blocks({ blocks }: { blocks: unknown }) {
  const parsed = parseBlocks(blocks);
  return (
    <div className="stack">
      {parsed.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
    </div>
  );
}

function BlockView({ block }: { block: ContentBlock }) {
  if (block.type === "heading") {
    const Tag = block.level === 3 ? "h3" : "h2";
    return <Tag>{block.text}</Tag>;
  }
  if (block.type === "paragraph") return <p>{block.text}</p>;
  if (block.type === "quote") {
    return (
      <blockquote className="callout">
        <p>{block.text}</p>
        {block.cite ? <cite>{block.cite}</cite> : null}
      </blockquote>
    );
  }
  if (block.type === "list") {
    const List = block.ordered ? "ol" : "ul";
    return (
      <List>
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </List>
    );
  }
  if (block.type === "image" && block.mediaId) {
    return <img className="content-image" src={`/media/${block.mediaId}?size=content`} alt={block.alt || ""} />;
  }
  if (block.type === "link" && isSafeHref(block.href)) return <a href={block.href}>{block.label}</a>;
  if (block.type === "button" && isSafeHref(block.href)) {
    return (
      <a className="button" href={block.href}>
        {block.label}
      </a>
    );
  }
  if (block.type === "callout") {
    return (
      <div className="callout">
        <h3>{block.title}</h3>
        <p>{block.text}</p>
      </div>
    );
  }
  if (block.type === "cta") {
    return (
      <div className="callout">
        <h3>{block.title}</h3>
        <p>{block.text}</p>
        {isSafeHref(block.href) ? (
          <a className="button" href={block.href}>
            {block.label}
          </a>
        ) : null}
      </div>
    );
  }
  if (block.type === "table") {
    return (
      <table className="table">
        <thead>
          <tr>
            {block.headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (block.type === "columns") {
    return (
      <div className="two-col">
        <Blocks blocks={block.left} />
        <Blocks blocks={block.right} />
      </div>
    );
  }
  if (block.type === "reusable") {
    return <Blocks blocks={block.blocks} />;
  }
  if (block.type === "video" && isSafeVideo(block.url)) {
    return (
      <iframe
        src={block.url}
        title="Embedded video"
        style={{ width: "100%", minHeight: 320, border: 0 }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return null;
}

export function PageSections({
  sections,
}: {
  sections: { type: string; config: unknown }[];
}) {
  return (
    <>
      {sections.map((section, index) => (
        <SectionView key={index} type={section.type} config={section.config as Record<string, unknown>} />
      ))}
    </>
  );
}

function SectionView({ type, config }: { type: string; config: Record<string, unknown> }) {
  if (type === "hero") {
    return (
      <section className="hero">
        <div className="wrap">
          <div className="eyebrow">{String(config.eyebrow ?? "")}</div>
          <h1>{String(config.title ?? "")}</h1>
          <p>{String(config.text ?? "")}</p>
          <div className="actions">
            {config.primaryHref ? (
              <a className="button" href={String(config.primaryHref)}>
                {String(config.primaryLabel ?? "Continue")}
              </a>
            ) : null}
            {config.secondaryHref ? (
              <a className="button secondary" href={String(config.secondaryHref)}>
                {String(config.secondaryLabel ?? "Learn more")}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    );
  }
  if (type === "callout") {
    return (
      <section className="section">
        <div className="wrap">
          <div className="callout">
            <h2>{String(config.title ?? "")}</h2>
            <p>{String(config.text ?? "")}</p>
          </div>
        </div>
      </section>
    );
  }
  if (type === "features") {
    const items = Array.isArray(config.items) ? (config.items as { title: string; text: string }[]) : [];
    return (
      <section className="section">
        <div className="wrap">
          <h2>{String(config.title ?? "")}</h2>
          <div className="grid">
            {items.map((item) => (
              <article className="card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }
  if (type === "rich") {
    return (
      <section className="section">
        <div className="wrap">
          <Blocks blocks={config.blocks} />
        </div>
      </section>
    );
  }
  if (type === "table") {
    const headers = Array.isArray(config.headers) ? config.headers.map(String) : [];
    const rows = Array.isArray(config.rows) ? (config.rows as unknown[][]).map((row) => row.map(String)) : [];
    return (
      <section className="section">
        <div className="wrap">
          {config.title ? <h2>{String(config.title)}</h2> : null}
          <table className="table">
            <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
            <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>
    );
  }
  if (type === "video") {
    const url = String(config.url ?? "");
    return (
      <section className="section">
        <div className="wrap">
          {config.title ? <h2>{String(config.title)}</h2> : null}
          {isSafeVideo(url) ? (
            <iframe src={url} title={String(config.title || "Embedded video")} style={{ width: "100%", minHeight: 320, border: 0 }} allowFullScreen />
          ) : null}
        </div>
      </section>
    );
  }
  if (type === "columns") {
    return (
      <section className="section">
        <div className="wrap two-col">
          <Blocks blocks={config.left} />
          <Blocks blocks={config.right} />
        </div>
      </section>
    );
  }
  if (type === "cta") {
    return (
      <section className="section">
        <div className="wrap callout">
          <h2>{String(config.title ?? "")}</h2>
          <p>{String(config.text ?? "")}</p>
          {config.href ? (
            <a className="button" href={String(config.href)}>
              {String(config.label ?? "Continue")}
            </a>
          ) : null}
        </div>
      </section>
    );
  }
  return null;
}
