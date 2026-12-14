"use client";

import React, { useContext, type ComponentProps } from "react";
import NextLink from "next/link";
import { PageTransitionContext } from "./context";
import { shouldAnimateTransition } from "@/motion/transition-routes";

export default function TransitionLink(props: ComponentProps<typeof NextLink>) {
  const transition = useContext(PageTransitionContext);
  if (!transition) return <NextLink {...props} />;
  return <NextLink {...props} onNavigate={(event) => {
    let prevented = false;
    props.onNavigate?.({ preventDefault() { prevented = true; event.preventDefault(); } });
    if (prevented || "data-no-transition" in props) return;
    if (typeof props.href !== "string") return;
    const href = props.href;
    if (!shouldAnimateTransition(window.location.pathname, href)) return;
    event.preventDefault();
    void transition.navigate(href, { replace: props.replace });
  }} />;
}
