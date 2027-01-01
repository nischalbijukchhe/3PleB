import { CsrfField } from "./CsrfField";
import { SeoFields } from "./SeoFields";
import { saveArticle } from "@/app/admin/actions";
import { parseBlocks, type ContentBlock } from "@/lib/blocks";
import { ArticleBodyEditor } from "./ArticleBodyEditor";

export async function ArticleForm({
  article,
  categories,
  media,
  reusable,
}: {
  article?: {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    body: unknown;
    contentType: string;
    authorName: string;
    categoryId: string | null;
    featuredMediaId: string | null;
    seoTitle: string;
    seoDescription: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    noIndex: boolean;
    tags: { tag: { name: string } }[];
  };
  categories: { id: string; name: string }[];
  media: { id: string; name: string }[];
  reusable: { id: string; name: string; blocks: ContentBlock[] }[];
}) {
  return (
    <form className="form" action={saveArticle}>
      <CsrfField />
      {article ? <input type="hidden" name="id" value={article.id} /> : null}
      <label>Title<input name="title" required defaultValue={article?.title || ""} /></label>
      <label>Slug<input name="slug" defaultValue={article?.slug || ""} /></label>
      <label>Excerpt<textarea name="excerpt" required defaultValue={article?.excerpt || ""} /></label>
      <ArticleBodyEditor initial={article ? parseBlocks(article.body) : [{ type: "paragraph", text: "" }]} media={media} reusable={reusable} />
      <label>Type
        <select name="contentType" defaultValue={article?.contentType || "article"}>
          {["article", "technology insight", "research", "news", "announcement", "product update", "case study", "whitepaper"].map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </label>
      <label>Author<input name="authorName" defaultValue={article?.authorName || ""} /></label>
      <label>Category
        <select name="categoryId" defaultValue={article?.categoryId || ""}>
          <option value="">None</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <label>Tags, comma separated<input name="tags" defaultValue={article?.tags.map((row) => row.tag.name).join(", ") || ""} /></label>
      <label>Featured image
        <select name="featuredMediaId" defaultValue={article?.featuredMediaId || ""}>
          <option value="">None</option>
          {media.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <SeoFields values={article} />
      <button className="button" type="submit">Save article</button>
    </form>
  );
}
