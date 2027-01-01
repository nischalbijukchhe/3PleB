"use client";

import { useState } from "react";
import type { ContentBlock } from "@/lib/blocks";
import { BlockEditor } from "./BlockEditor";

export function ReusableBlockForm({
  media,
  csrf,
  action,
}: {
  media: { id: string; name: string }[];
  csrf: string;
  action: (form: FormData) => Promise<void>;
}) {
  const [blocks, setBlocks] = useState<ContentBlock[]>([{ type: "paragraph", text: "Reusable Purpleclone content." }]);
  return (
    <form className="form card" action={action}>
      <h3>Add reusable block</h3>
      <input type="hidden" name="csrf" value={csrf} />
      <label>Name<input name="name" required /></label>
      <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
      <BlockEditor blocks={blocks} onChange={setBlocks} media={media} reusable={[]} />
      <button className="button" type="submit">Save reusable block</button>
    </form>
  );
}
