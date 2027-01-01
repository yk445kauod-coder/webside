import type { Metadata } from "next";
import { AiOnboarding } from "@/components/wizard/ai-onboarding";
import { TEMPLATE_CATALOG } from "@/lib/template-site";

export const metadata: Metadata = { title: "Create a site" };

export default function NewSitePage() {
  // Creation is paused while the templates are rebuilt.
  if (TEMPLATE_CATALOG.length === 0) {
    return <p className="p-6 text-center text-muted">إنشاء المواقع متوقف مؤقتاً لحد ما نجهّز التصميمات الجديدة.</p>;
  }
  return <AiOnboarding />;
}
