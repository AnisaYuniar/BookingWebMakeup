"use client";

import React, { useState } from "react";
import { Plus } from "@phosphor-icons/react";
import { faqItems } from "@/data/faq";
import { useLocale } from "@/lib/i18n/context";

export function FaqBand() {
  const { locale, dict } = useLocale();
  const [openIds, setOpenIds] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <section
      data-testid="faq-section"
      aria-label={dict.faqSection.ariaLabel}
      style={{ backgroundColor: "var(--faq-section-bg)" }}
      className="relative border-t border-hairline"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28 lg:py-32">
        {/* Top-left giant italic serif headline matching Sonder reference */}
        <h2 className="pointer-events-none select-none font-serif text-[clamp(3rem,1.4rem+6.8vw,6.9rem)] font-normal uppercase italic leading-[0.88] tracking-[-0.03em] text-accent">
          <span className="block">{dict.faqSection.headingLine1}</span>
          <span className="block">{dict.faqSection.headingLine2}</span>
        </h2>

        {/* Right-aligned accordion stack sitting cleanly below the headline on desktop */}
        <div className="relative z-10 mt-8 space-y-3 lg:ml-auto lg:mt-4 lg:w-[56%]">
          {faqItems.map((item) => {
            const isOpen = openIds.includes(item.id);
            const question =
              locale === "id" ? item.questionId : item.questionEn;
            const answer = locale === "id" ? item.answerId : item.answerEn;
            const panelId = `${item.id}-panel`;
            const buttonId = `${item.id}-trigger`;

            return (
              <div
                key={item.id}
                data-faq-item={item.id}
                style={{ backgroundColor: "var(--faq-card-bg)" }}
                className="rounded-lg border border-hairline shadow-[0_1px_2px_rgba(27,22,21,0.04)] transition-colors duration-200 hover:border-ink/25"
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left sm:px-7 sm:py-6"
                  >
                    <span className="font-serif text-[1.125rem] font-normal leading-snug tracking-[-0.01em] text-ink sm:text-[1.28rem]">
                      {question}
                    </span>
                    <Plus
                      size={18}
                      weight="regular"
                      aria-hidden="true"
                      className={`shrink-0 text-ink/80 transition-transform duration-300 ease-out ${
                        isOpen ? "rotate-45" : "rotate-0"
                      }`}
                    />
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-6 pt-0.5 pr-12 text-sm leading-relaxed text-muted sm:px-7 sm:pb-6 sm:pr-14 sm:text-[0.95rem]">
                      {answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
