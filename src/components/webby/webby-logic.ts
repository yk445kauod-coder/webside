import type { Lang } from "@/lib/i18n";

/** Pages where Webby appears: the marketing pages and the dashboard, but not the site editor (it has its own agent chat). */
export function webbyShows(path: string): boolean {
  if (path === "/" || path === "/pricing") return true;
  if (!path.startsWith("/dashboard")) return false;
  return !/^\/dashboard\/sites\/[^/]+/.test(path);
}

export function webbyText(lang: Lang) {
  return lang === "ar"
    ? {
        title: "ويبي", open: "افتح محادثة مع ويبي", close: "اقفل المحادثة", send: "إرسال", placeholder: "اسأل ويبي…",
        hello: "أنا ويبي. اسألني عن الباقات أو الأسعار أو إزاي تبدأ موقعك.",
        hints: ["الباقات والأسعار", "إزاي أبدأ موقعي؟", "إيه اللي مش متضمن؟"],
        thinking: "بفكر…", unsure: "مش متأكد، بص على صفحة الأسعار أو كلم الدعم.",
        rate: "استنى لحظة وجرّب تاني.", down: "ويبي مش متاح دلوقتي، جرّب بعد شوية.",
      }
    : {
        title: "Webby", open: "Open chat with Webby", close: "Close chat", send: "Send", placeholder: "Ask Webby…",
        hello: "I'm Webby. Ask me about plans, prices or how to start your site.",
        hints: ["Plans and prices", "How do I start my site?", "What is not included?"],
        thinking: "Thinking…", unsure: "Not sure. Check the Pricing page or contact support.",
        rate: "Give it a moment and try again.", down: "Webby is unavailable right now. Try again soon.",
      };
}
