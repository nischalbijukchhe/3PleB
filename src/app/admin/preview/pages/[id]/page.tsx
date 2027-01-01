import { redirect } from "next/navigation";

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { id } = await params;
  const { view } = await searchParams;
  redirect(`/preview/view/${id}?view=${view === "mobile" ? "mobile" : "desktop"}`);
}
