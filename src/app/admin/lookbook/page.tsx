import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  AdminLookbookClient,
  type AdminLookbookRow,
} from "@/components/admin/AdminLookbookClient";

export const dynamic = "force-dynamic";

export default async function AdminLookbookPage() {
  const supabase = getSupabaseAdmin();
  let items: AdminLookbookRow[] = [];
  let packageOptions: { id: string; nameId: string }[] = [];

  if (supabase) {
    const [{ data: lookRows }, { data: pkgRows }] = await Promise.all([
      supabase
        .from("LookbookItem")
        .select("*")
        .order("sortOrder", { ascending: true }),
      supabase
        .from("ServicePackage")
        .select("id, nameId")
        .order("sortOrder", { ascending: true }),
    ]);

    items = (lookRows ?? []) as AdminLookbookRow[];
    packageOptions = (pkgRows ?? []) as { id: string; nameId: string }[];
  }

  return (
    <AdminLookbookClient items={items} packageOptions={packageOptions} />
  );
}
