"use client";

import React from "react";
import Link from "@/components/transitions/TransitionLink";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";

export default function NotFound() {
  const { dict } = useLocale();

  return (
    <section className="shell-app flex min-h-[70dvh] flex-col justify-center py-24">
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
        404 / {dict.notFound.eyebrow}
      </p>
      <h1 className="mt-5 max-w-[16ch] text-[clamp(2.25rem,1.4rem+3.2vw,4.25rem)] font-medium leading-[1.03] tracking-[-0.025em] text-ink">
        {dict.notFound.heading}
      </h1>
      <p className="mt-5 max-w-xl text-base text-muted">{dict.notFound.body}</p>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link
          href="/"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{dict.cta.backHome}</span>
        </Link>
        <Link
          href="/lookbook"
          className="inline-flex h-12 items-center gap-2 rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink"
        >
          <span>{dict.cta.exploreLookbook}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
