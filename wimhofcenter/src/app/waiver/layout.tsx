import type { ReactNode } from "react";
import { InEnglish } from "@/components/in-english";

export default function Layout({ children }: { children: ReactNode }) {
  return <InEnglish>{children}</InEnglish>;
}
