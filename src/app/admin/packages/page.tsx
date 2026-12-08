import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  AdminPackagesClient,
  type AdminPackageRow,
} from "@/components/admin/AdminPackagesClient";

export const dynamic = "force-dynamic";

export default async function AdminPackagesPage() {
  const supabase = getSupabaseAdmin();
  let packages: AdminPackageRow[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("ServicePackage")
      .select("*")
      .order("sortOrder", { ascending: true });
    packages = (data ?? []) as AdminPackageRow[];
  }

  return <AdminPackagesClient packages={packages} />;
}
