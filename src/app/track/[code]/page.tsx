import { redirect } from "next/navigation";

export default async function TrackCodePage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { code } = await params;
  const { token } = await searchParams;
  const normalized = code.trim().toUpperCase();
  const query = new URLSearchParams({ code: normalized });
  if (token) {
    query.set("token", token);
  }
  redirect(`/book?${query.toString()}#track`);
}
