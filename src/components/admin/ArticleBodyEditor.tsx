"use client";

import { useState } from "react";
import type { ContentBlock } from "@/lib/blocks";
import { BlockEditor } from "./BlockEditor";

export function ArticleBodyEditor({
  initial,
  media,
  reusable,
}: {
  initial: ContentBlock[];
  media: { id: string; name: string }[];
  reusable: { id: string; name: string; blocks: ContentBlock[] }[];
}) {
  const [blocks, setBlocks] = useState(initial);
  return (
    <div className="stack">
      <input type="hidden" name="bodyBlocks" value={JSON.stringify(blocks)} />
      <strong>Article content</strong>
      <BlockEditor blocks={blocks} onChange={setBlocks} media={media} reusable={reusable} />
    </div>
  );
}
