import React from "react";
import { SplitHero } from "@/components/landing/SplitHero";
import { LookbookIndex } from "@/components/landing/LookbookIndex";
import { StickyPackages } from "@/components/landing/StickyPackages";
import { StudioFilmstrip } from "@/components/landing/StudioFilmstrip";
import { TestimonialsBand } from "@/components/landing/TestimonialsBand";

export default function HomePage() {
  return (
    <>
      <SplitHero />
      <LookbookIndex />
      <StickyPackages />
      <StudioFilmstrip />
      <TestimonialsBand />
    </>
  );
}
