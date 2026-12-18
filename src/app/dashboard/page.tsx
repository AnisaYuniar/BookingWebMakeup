import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { parsePaymentMeta } from "@/lib/booking/payment-scheme";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
import { claimGuestTicketIfVerified } from "@/lib/booking/claim-guest-ticket";
import {
  servicePackages,
  type PackageCategory,
  type ServicePackageData,
} from "@/data/packages";
import {
  UserDashboardClient,
  type UserOrderView,
  type PaymentMethodInfo,
} from "@/components/user/UserDashboardClient";

export const metadata: Metadata = {
  title: "Panel User",
  description: "Pantau status reservasi, batas waktu pembayaran, dan unggah bukti transfer Anda.",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await requireUser("/dashboard");
  const supabaseAdmin = getSupabaseAdmin();

  let orders: UserOrderView[] = [];
  let paymentMethods: PaymentMethodInfo[] = [];
  let catalogPackages: ServicePackageData[] = servicePackages;

  if (supabaseAdmin) {
    // Claim guest orders placed with the same verified email (skip auto-confirmed accounts)
    if (
      ctx.user.email_confirmed_at &&
      ctx.user.email &&
      !ctx.user.app_metadata?.auto_confirmed
    ) {
      const { data: candidates } = await supabaseAdmin
        .from("Order")
        .select("id, trackingCode, customerEmail, userId")
        .is("userId", null)
        .ilike("customerEmail", ctx.user.email);
      await Promise.all((candidates ?? [])
        .filter((order) => order.customerEmail.toLowerCase() === ctx.user.email!.toLowerCase())
        .map((order) => claimGuestTicketIfVerified(supabaseAdmin, order, ctx)));
    }

    const [{ data: orderRows }, { data: pkgRows }, { data: pmRows }] = await Promise.all([
      supabaseAdmin
        .from("Order")
        .select("*")
        .eq("userId", ctx.user.id)
        .order("createdAt", { ascending: false }),
      supabaseAdmin
        .from("ServicePackage")
        .select(
          "id, slug, category, nameId, nameEn, descriptionId, descriptionEn, priceIdr, durationMinutes, bufferMinutes, imageUrl, sortOrder, isActive",
        )
        .order("sortOrder", { ascending: true }),
      supabaseAdmin
        .from("PaymentMethod")
        .select("id, code, nameId, nameEn, bankName, accountNumber, accountHolder, instructionsId, instructionsEn")
        .eq("isActive", true)
        .order("sortOrder", { ascending: true }),
    ]);

    paymentMethods = (pmRows ?? []) as PaymentMethodInfo[];
    const staticPkgById = new Map(servicePackages.map((p) => [p.id, p]));
    const staticPkgBySlug = new Map(servicePackages.map((p) => [p.slug, p]));

    if (pkgRows && pkgRows.length > 0) {
      const mapped = pkgRows
        .filter((row) => row.isActive !== false)
        .map((row): ServicePackageData => {
          const fallback =
            staticPkgById.get(row.id) ?? staticPkgBySlug.get(row.slug);
          const category = (
            row.category === "REGULAR" ||
            row.category === "SPECIAL_OCCASION" ||
            row.category === "ADD_ON"
              ? row.category
              : fallback?.category ?? "REGULAR"
          ) as PackageCategory;

          return {
            id: row.id,
            slug: row.slug || fallback?.slug || row.id,
            category,
            nameId: row.nameId || fallback?.nameId || row.id,
            nameEn: row.nameEn || fallback?.nameEn || row.nameId || row.id,
            descriptionId:
              row.descriptionId || fallback?.descriptionId || "",
            descriptionEn:
              row.descriptionEn || fallback?.descriptionEn || "",
            includesId: fallback?.includesId ?? [],
            includesEn: fallback?.includesEn ?? [],
            priceIdr: Number(row.priceIdr ?? fallback?.priceIdr ?? 0),
            durationMinutes: Number(
              row.durationMinutes ?? fallback?.durationMinutes ?? BOOKING_SLOT_MINUTES,
            ),
            bufferMinutes: Number(
              row.bufferMinutes ?? fallback?.bufferMinutes ?? 15,
            ),
            imageUrl:
              row.imageUrl || fallback?.imageUrl || "/images/GRADUATION.JPG",
            isAddOn: category === "ADD_ON" || Boolean(fallback?.isAddOn),
            sortOrder: Number(row.sortOrder ?? fallback?.sortOrder ?? 99),
            isActive: true,
            placeholder: false,
          };
        });
      if (mapped.length > 0) {
        catalogPackages = mapped;
      }
    }

    const pkgMap = new Map(
      (pkgRows ?? []).map((p) => [p.id, { nameId: p.nameId, nameEn: p.nameEn }]),
    );

    const orderIds = (orderRows ?? []).map((o) => o.id);
    if (orderIds.length > 0) {
      const [{ data: itemRows }, { data: proofRows }, { data: historyRows }] =
        await Promise.all([
          supabaseAdmin.from("OrderItem").select("*").in("orderId", orderIds),
          supabaseAdmin
            .from("PaymentProof")
            .select("*")
            .in("orderId", orderIds)
            .order("uploadedAt", { ascending: false }),
          supabaseAdmin
            .from("OrderStatusHistory")
            .select("*")
            .in("orderId", orderIds)
            .order("createdAt", { ascending: true }),
        ]);

      const proofUrls = new Map<string, string>();
      await Promise.all(
        (proofRows ?? []).map(async (proof) => {
          if (proof.storagePath && !proof.storagePath.startsWith("manual-confirmation/")) {
            const { data: signed } = await supabaseAdmin.storage
              .from("payment-proofs")
              .createSignedUrl(proof.storagePath, 600);
            if (signed?.signedUrl) {
              proofUrls.set(proof.id, signed.signedUrl);
            }
          }
        }),
      );

      orders = (orderRows ?? []).map((order) => {
        const paymentMeta = parsePaymentMeta(order.skinNotes, order.totalAmountIdr);
        return {
          id: order.id,
          trackingCode: order.trackingCode,
          status: order.status,
          serviceLocation: order.serviceLocation,
          serviceAddress: order.serviceAddress,
          slotStart: order.slotStart,
          slotEnd: order.slotEnd,
          totalAmountIdr: order.totalAmountIdr,
          paymentScheme: paymentMeta.paymentScheme,
          payableNowIdr: paymentMeta.payableNowIdr,
          remainingIdr: paymentMeta.remainingIdr,
          skinNotes: paymentMeta.cleanSkinNotes,
          expiresAt: order.expiresAt,
          createdAt: order.createdAt,
          items: (itemRows ?? [])
            .filter((i) => i.orderId === order.id)
            .map((i) => ({
              id: i.id,
              packageId: i.packageId,
              nameId: pkgMap.get(i.packageId)?.nameId ?? i.packageId,
              nameEn: pkgMap.get(i.packageId)?.nameEn ?? i.packageId,
              quantity: i.quantity,
              unitPriceIdr: i.unitPriceIdr,
              unitDurationMinutes: i.unitDurationMinutes,
            })),
          proofs: (proofRows ?? [])
            .filter((p) => p.orderId === order.id)
            .map((p) => ({
              id: p.id,
              bankSenderName: p.bankSenderName,
              referenceNumber: p.referenceNumber,
              reviewStatus: p.reviewStatus,
              adminNote: p.adminNote,
              uploadedAt: p.uploadedAt,
              reviewedAt: p.reviewedAt,
              signedUrl: proofUrls.get(p.id) ?? null,
            })),
          history: (historyRows ?? [])
            .filter((h) => h.orderId === order.id)
            .map((h) => ({
              id: h.id,
              toStatus: h.toStatus,
              note: h.note,
              createdAt: h.createdAt,
            })),
        };
      });
    }
  }

  return (
    <UserDashboardClient
      profile={ctx.profile}
      orders={orders}
      paymentMethods={paymentMethods}
      packages={catalogPackages}
    />
  );
}
