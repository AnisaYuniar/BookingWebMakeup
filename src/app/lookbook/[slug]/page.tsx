import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lookbookItems } from "@/data/lookbook";
import { servicePackages } from "@/data/packages";
import { LookDetailClient } from "@/components/pages/LookDetailClient";

export function generateStaticParams() {
  return lookbookItems.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const look = lookbookItems.find((item) => item.slug === slug);
  if (!look) {
    return { title: "Look Tidak Ditemukan" };
  }
  return {
    title: look.titleId,
    description: look.summaryId,
    alternates: { canonical: `/lookbook/${look.slug}` },
  };
}

export default async function LookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentIndex = lookbookItems.findIndex((item) => item.slug === slug);
  if (currentIndex === -1) {
    notFound();
  }

  const look = lookbookItems[currentIndex];
  const pairedPackage =
    servicePackages.find((pkg) => pkg.id === look.packageId) ?? servicePackages[0];
  const nextLook = lookbookItems[(currentIndex + 1) % lookbookItems.length];

  return (
    <LookDetailClient
      look={look}
      pairedPackage={pairedPackage}
      nextLook={nextLook}
    />
  );
}
