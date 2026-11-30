import type { Metadata } from "next";
import { loadPricing, loadMethods, loadIntegrations } from "@/lib/platform";
import { PlatformForms } from "@/components/site/sudo-platform";

export const metadata: Metadata = { title: "Platform · SUDO" };
export const dynamic = "force-dynamic";

export default async function PlatformPage() {
  const [pricing, methods, integrations] = await Promise.all([loadPricing(), loadMethods(), loadIntegrations()]);
  return (
    <div>
      <div className="mb-8">
        <h1 className="ws-h1">Platform</h1>
        <p className="mt-1 text-muted">Prices, billing, payment methods and integrations. Everything customers see is read from here.</p>
      </div>
      <PlatformForms pricing={pricing} methods={methods} integrations={integrations} />
    </div>
  );
}
