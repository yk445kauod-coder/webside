import type { Metadata } from "next";
import Link from "next/link";
import { AiOnboarding } from "@/components/wizard/ai-onboarding";
import { TEMPLATE_CATALOG } from "@/lib/template-site";

export const metadata: Metadata = { title: "Create a site" };

export default function NewSitePage() {
  // Creation is paused while the templates are rebuilt.
  if (TEMPLATE_CATALOG.length === 0) {
    return (
      <p className="p-6 text-center text-muted">
        القوالب الجديدة لسه بتتجهّز. تقدر تبني دلوقتي مع <Link href="/dashboard/studio" className="font-semibold underline">Webby Studio</Link>.
      </p>
    );
  }
  return <AiOnboarding />;
}
