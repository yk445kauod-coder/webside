import type { Metadata } from "next";
import { ResetForm } from "@/components/ui/reset-forms";

export const metadata: Metadata = { title: "كلمة سر جديدة", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <ResetForm token={token} />
    </main>
  );
}
