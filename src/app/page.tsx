import React from "react";
import { SplitHero } from "@/components/landing/SplitHero";
import { OurEthosBand } from "@/components/landing/OurEthosBand";
import { StyleShowcaseMenu } from "@/components/landing/StyleShowcaseMenu";
import { ArtistSpotlightCard } from "@/components/landing/ArtistSpotlightCard";
import { FaqBand } from "@/components/landing/FaqBand";
import { TestimonialsBand } from "@/components/landing/TestimonialsBand";

export default function HomePage() {
  return (
    <>
      <SplitHero />
      <OurEthosBand />
      <StyleShowcaseMenu />
      <ArtistSpotlightCard />
      <TestimonialsBand />
      <FaqBand />
    </>
  );
}
