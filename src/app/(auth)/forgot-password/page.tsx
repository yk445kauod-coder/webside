import type { Metadata } from "next";
import { ForgotForm } from "@/components/ui/reset-forms";

export const metadata: Metadata = { title: "نسيت كلمة السر" };

export default function ForgotPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <ForgotForm />
    </main>
  );
}
