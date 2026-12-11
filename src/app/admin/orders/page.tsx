import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { parsePaymentMeta } from "@/lib/booking/payment-scheme";
import {
  AdminOrdersClient,
  type AdminOrderRow,
} from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const resolvedParams = searchParams ? await searchParams : {};
  const initialQuery =
    typeof resolvedParams.q === "string" ? resolvedParams.q : "";
  const supabase = getSupabaseAdmin();
  let orders: AdminOrderRow[] = [];

  if (supabase) {
    const [{ data: orderRows }, { data: pkgRows }, { data: methodRows }] = await Promise.all([
      supabase
        .from("Order")
        .select("*")
        .order("createdAt", { ascending: false })
        .limit(100),
      supabase.from("ServicePackage").select("id, nameId"),
      supabase.from("PaymentMethod").select("id, nameId"),
    ]);

    const pkgMap = new Map((pkgRows ?? []).map((p) => [p.id, p.nameId]));
    const methodMap = new Map((methodRows ?? []).map((method) => [method.id, method.nameId]));
    const orderIds = (orderRows ?? []).map((o) => o.id);

    if (orderIds.length > 0) {
      const [{ data: itemRows }, { data: proofRows }, { data: refRows }] =
        await Promise.all([
          supabase.from("OrderItem").select("*").in("orderId", orderIds),
          supabase
            .from("PaymentProof")
            .select("*")
            .in("orderId", orderIds)
            .order("uploadedAt", { ascending: false }),
          supabase
            .from("ReferenceImage")
            .select("*")
            .in("orderId", orderIds)
            .order("sortOrder", { ascending: true }),
        ]);

      const proofUrls = new Map<string, string>();
      const refUrls = new Map<string, string>();

      await Promise.all([
        ...(proofRows ?? []).map(async (p) => {
          if (p.storagePath && !p.storagePath.startsWith("manual-confirmation/")) {
            const { data } = await supabase.storage
              .from("payment-proofs")
              .createSignedUrl(p.storagePath, 600);
            if (data?.signedUrl) proofUrls.set(p.id, data.signedUrl);
          }
        }),
        ...(refRows ?? []).map(async (r) => {
          if (r.storagePath) {
            const { data } = await supabase.storage
              .from("booking-references")
              .createSignedUrl(r.storagePath, 600);
            if (data?.signedUrl) refUrls.set(r.id, data.signedUrl);
          }
        }),
      ]);

      orders = (orderRows ?? []).map((o) => {
        const paymentMeta = parsePaymentMeta(o.skinNotes, o.totalAmountIdr);
        return {
          id: o.id,
          trackingCode: o.trackingCode,
          status: o.status,
          customerName: o.customerName,
          customerEmail: o.customerEmail,
          customerPhone: o.customerPhone,
          serviceLocation: o.serviceLocation,
          serviceAddress: o.serviceAddress,
          slotStart: o.slotStart,
          slotEnd: o.slotEnd,
          totalAmountIdr: o.totalAmountIdr,
          paymentScheme: paymentMeta.paymentScheme,
          paymentMethodName: o.paymentMethodId ? methodMap.get(o.paymentMethodId) ?? "QRIS" : "QRIS",
          payableNowIdr: paymentMeta.payableNowIdr,
          remainingIdr: paymentMeta.remainingIdr,
          skinNotes: paymentMeta.cleanSkinNotes,
          createdAt: o.createdAt,
          items: (itemRows ?? [])
            .filter((i) => i.orderId === o.id)
            .map((i) => ({
              id: i.id,
              name: pkgMap.get(i.packageId) ?? i.packageId,
              quantity: i.quantity,
              unitPriceIdr: i.unitPriceIdr,
            })),
          proofs: (proofRows ?? [])
            .filter((p) => p.orderId === o.id)
            .map((p) => ({
              id: p.id,
              paymentMethodName: p.paymentMethodId ? methodMap.get(p.paymentMethodId) ?? p.paymentMethodCode ?? "QRIS" : p.paymentMethodCode ?? "QRIS",
              paymentScheme: p.paymentScheme ?? paymentMeta.paymentScheme,
              amountIdr: p.amountIdr ?? paymentMeta.payableNowIdr,
              bankSenderName: p.bankSenderName,
              referenceNumber: p.referenceNumber,
              reviewStatus: p.reviewStatus,
              adminNote: p.adminNote,
              uploadedAt: p.uploadedAt,
              signedUrl: proofUrls.get(p.id) ?? null,
            })),
          references: (refRows ?? [])
            .filter((r) => r.orderId === o.id)
            .map((r) => ({
              id: r.id,
              signedUrl: refUrls.get(r.id) ?? null,
            })),
        };
      });
    }
  }

  return <AdminOrdersClient orders={orders} initialQuery={initialQuery} />;
}
