"use client";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

let configured = false;
export function setupMotion() {
  if (configured) return;
  configured = true;
  gsap.registerPlugin(CustomEase);
  CustomEase.create("sweep", "0.77, 0, 0.175, 1");
}
