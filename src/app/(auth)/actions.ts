"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// Not exported: "use server" modules may only export async functions.
const MIN_PASSWORD_LENGTH = 8;

const signUpSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(128, "Password is too long."),
  displayName: z.string().trim().min(1).max(60).optional(),
});


const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(128),
});

const BUSY = "The service is busy right now. Please try again in a moment.";

export type AuthState = {
  error?: string;
  /** Neutral, non-error message (e.g. "check your inbox"). */
  notice?: string;
};

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input.";
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: formData.get("password"),
    displayName: formData.get("displayName") || undefined,
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  if (formData.get("consent") !== "on") return { error: "Please accept the Terms and Privacy Policy to create an account." };

  let data, error;
  try {
    const supabase = await createClient();
    ({ data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { data: { display_name: parsed.data.displayName } },
    }));
  } catch {
    return { error: BUSY };
  }
  if (error) return { error: error.message };

  // With email confirmation enabled there is no session yet. Redirecting to
  // /dashboard would just bounce the user to /login with no explanation.
  if (!data.session) {
    return {
      notice: "Almost there — check your inbox and confirm your email, then sign in.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  let error;
  try {
    const supabase = await createClient();
    ({ error } = await supabase.auth.signInWithPassword(parsed.data));
  } catch {
    return { error: BUSY };
  }
  if (error) {
    // Don't echo provider internals; keep the message about the credentials.
    return {
      error:
        error.code === "email_not_confirmed"
          ? "Confirm your email first — we sent you a link."
          : "That email and password don't match.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
