import type { ReactNode } from "react";
import { GuestCheckoutLayout } from "@/components/booking/GuestCheckoutLayout";

export default function TrackLayout({ children }: { children: ReactNode }) {
  return <GuestCheckoutLayout>{children}</GuestCheckoutLayout>;
}
