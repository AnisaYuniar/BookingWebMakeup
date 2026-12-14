import type { ReactNode } from "react";
import { TrackingLayout } from "@/components/tracking/TrackingLayout";
import "@/components/tracking/tracking.css";

export default function TrackLayout({ children }: { children: ReactNode }) {
  return <TrackingLayout>{children}</TrackingLayout>;
}
