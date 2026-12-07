import React from "react";
import { SplitHero } from "@/components/landing/SplitHero";
import { OurEthosBand } from "@/components/landing/OurEthosBand";
import { StyleShowcaseMenu } from "@/components/landing/StyleShowcaseMenu";
import { StickyPackages } from "@/components/landing/StickyPackages";
import { TestimonialsBand } from "@/components/landing/TestimonialsBand";

export default function HomePage() {
  return (
    <>
      <SplitHero />
      <OurEthosBand />
      <StyleShowcaseMenu />
      <StickyPackages />
      <TestimonialsBand />
    </>
  );
}
