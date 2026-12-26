import { PlanCards, PricingExtras, CompareTable } from "@/components/marketing/pricing-parts";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Check,
  HeartHandshake,
  Monitor,
  Palette,
  PartyPopper,
  PenLine,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tablet,
  UtensilsCrossed,
  WandSparkles,
} from "lucide-react";
import { Wordmark } from "@/components/wordmark";
import { SiteFooterLinks } from "@/components/marketing/legal-shell";
import { Hero } from "@/components/marketing/hero";
import { Reveal } from "@/components/marketing/reveal";
import { PLAN_LIMITS, SITE_PLANS } from "@/lib/limits";
import type { Pricing } from "@/lib/pricing";
import { loadPricing } from "@/lib/platform";
import { getT } from "@/lib/lang";
import { siteOrigin } from "@/lib/site-origin";
import { LangSwitch } from "@/components/lang";

export async function generateMetadata(): Promise<Metadata> {
  const ar = (await getT()).lang === "ar";
  return {
    title: { absolute: ar ? "WebSide | موقع نضيف وسريع جاهز في دقايق" : "WebSide | A clean, fast website, ready in minutes" },
    description: ar
      ? "اختار قالب جاهز واحكيلنا عن شغلك، والذكاء الاصطناعي بيكتب النصوص بالعربي أو الإنجليزي. موقع بسيط للمنيو والكتالوج وصفحات التعريف بسعر واضح بالجنيه المصري، والنشر بضغطة."
      : "Pick a ready template, tell us about your business and AI writes the text in Arabic or English. A simple site for menus, catalogs and intro pages at a clear price in EGP.",
    alternates: { canonical: "/" },
  };
}

const TYPES = [
  { icon: Briefcase, label: "Businesses" },
  { icon: Palette, label: "Portfolios" },
  { icon: ShoppingBag, label: "Online shops" },
  { icon: UtensilsCrossed, label: "Restaurants" },
  { icon: PartyPopper, label: "Events & weddings" },
  { icon: PenLine, label: "Personal blogs" },
  { icon: Rocket, label: "Studios" },
  { icon: HeartHandshake, label: "Communities" },
];

const STEPS = [
  { n: "1", t: "Tell us what you do", d: "Pick the kind of site. We prepare smart starting words so you never face a blank page." },
  { n: "2", t: "Choose how it feels", d: "Colours, mood, sections. Every tap updates a live preview right next to you." },
  { n: "3", t: "Launch", d: "Hit one button. Your site is built, saved and ready to polish or send for review." },
];

type Faq = { q: string; a: string };

/** Answers to what a new customer asks before paying; numbers come from the live price list. */
function faqs(ar: boolean, pr: Pricing): Faq[] {
  const f = (n: number) => n.toLocaleString("en-US");
  const { menu, dynamic, agency } = pr.plans;
  return ar
    ? [
        { q: "محتاج أعرف برمجة؟", a: "لا. بتختار قالب، تحكيلنا عن شغلك، والموقع بيتكتب. أي تعديل بعد كده بتعمله من المحرر بالضغط على النص أو الصورة." },
        { q: "الوكيل بيعمل إيه بالظبط؟", a: "بيكتب كل نصوص القالب على قد نشاطك: العناوين والوصف والخدمات والمنيو. التصميم والألوان والحركة بتفضل زي ما هي، وتقدر تغيّر أي كلمة بإيدك." },
        { q: "التكلفة كام؟", a: `المنيو ${f(menu.setup)} جنيه مرة واحدة والاستضافة ${f(menu.hosting)} جنيه في الشهر. الكتالوج الديناميك ${f(dynamic.setup)} جنيه والاستضافة ${f(dynamic.hosting)} جنيه في الشهر. كل باقة لموقع واحد. وفيه باقة الوكالات ${f(agency.setup)} جنيه لحد ${agency.sites} موقع، استضافتها ${f(agency.hosting)} جنيه في الشهر.` },
        { q: "لو عايز تعديل بعد النشر؟", a: `كل باقة فيها تعديلات مجانية كل شهر (${menu.freeEdits} للمنيو و${dynamic.freeEdits} للديناميك). التعديل الزيادة بـ ${f(pr.editFee)} جنيه.` },
        { q: "أقدر ألغي الاستضافة؟", a: "أيوه، في أي وقت من صفحة الاشتراك، من غير غرامة. الاستضافة بتتدفع شهر بشهر." },
        { q: "إيه اللي بيحصل لموقعي لو لغيت؟", a: "الموقع بيتوقف عن النشر، لكن بياناتك فضلة محفوظة في حسابك. تقدر تصدّره كامل (HTML أو ZIP) وتحطه على أي استضافة، أو تنشره تاني وقت ما تحب." },
        { q: "أقدر أستخدم دومين بإسمي؟", a: `أيوه، بـ ${f(pr.domainFee)} جنيه إضافي. العنوان بيبقى بإسمك بدل web-side.pages.dev، فالعميل يثق فيه أكتر.` },
        { q: "إيه اللي مش موجود؟", a: "متجر إلكتروني كامل، والدفع أونلاين، وتطبيق موبايل. الباقات دي للمنيو والكتالوج وصفحات التعريف." },
        { q: "أدفع إزاي؟", a: "بتحوّل على InstaPay وبترفع إثبات التحويل من صفحة الاشتراك، وبنراجعه ونفعّل باقتك." },
        { q: "هل الموقع بتاعي أنا؟", a: "أيوه. تقدر تصدّر الموقع كامل (HTML أو ZIP) وتحطه على أي استضافة، من غير ما تفضل مربوط بينا." },
        { q: "لو الذكاء الاصطناعي ماشتغلش؟", a: "تكمّل بإيدك من المحرر، ولو المشكلة مستمرة ابعتلنا من صفحة الدعم وفريقنا بيرد عليك هناك." },
      ]
    : [
        { q: "Do I need to code?", a: "No. Pick a template, tell us about your business and the site is written for you. Edit anything later by clicking its text or image." },
        { q: "What does the agent actually do?", a: "It writes all of the template's text for your business: headings, descriptions, services, menu. The design, colours and motion stay as they are, and you can change any word by hand." },
        { q: "How much does it cost?", a: `Menu is ${f(menu.setup)} EGP once plus ${f(menu.hosting)} EGP a month hosting. Dynamic Catalog is ${f(dynamic.setup)} EGP plus ${f(dynamic.hosting)} EGP a month. Each covers one site. The Agency plan is ${f(agency.setup)} EGP for up to ${agency.sites} sites, hosting ${f(agency.hosting)} EGP a month.` },
        { q: "What if I want an edit after publishing?", a: `Every plan includes free edits each month (${menu.freeEdits} on Menu, ${dynamic.freeEdits} on Dynamic). An extra edit is ${f(pr.editFee)} EGP.` },
        { q: "Can I cancel hosting?", a: "Yes, any time from the subscription page, with no penalty. Hosting is paid month by month." },
        { q: "What happens to my site if I cancel?", a: "It stops being published, but your data stays in your account. You can export it whole (HTML or ZIP) and host it anywhere, or publish again whenever you like." },
        { q: "Can I use my own domain?", a: `Yes, for ${f(pr.domainFee)} EGP extra. The address carries your name instead of web-side.pages.dev, so customers trust it more.` },
        { q: "What is not included?", a: "A full online store, online payment and a mobile app. These plans are for menus, catalogs and intro pages." },
        { q: "How do I pay?", a: "Transfer through InstaPay and upload the receipt from the subscription page. We review it and activate your plan." },
        { q: "Is the site mine?", a: "Yes. Export the whole site (HTML or ZIP) and host it anywhere, with no lock-in." },
        { q: "What if the AI is down?", a: "Carry on by hand in the editor, and if it keeps failing send us a note from the support page. Our team replies there." },
      ];
}

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const pricing = await loadPricing();
  const t = await getT();
  const PRICING = SITE_PLANS.map((plan) => ({ plan, ...pricing.plans[plan] }));
  const fmt = (n: number) => n.toLocaleString("en-US");
  const origin = siteOrigin();
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${origin}/#org`, name: "WebSide", url: origin, logo: `${origin}/icons/icon-512.png` },
      { "@type": "WebSite", "@id": `${origin}/#site`, url: origin, name: "WebSide", inLanguage: ["ar", "en"], publisher: { "@id": `${origin}/#org` } },
      {
        "@type": "SoftwareApplication",
        name: "WebSide",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: origin,
        description: "Simple website builder on ready templates for menus, catalogs and intro pages, with a visual editor and one-click publishing, in Arabic and English.",
        offers: SITE_PLANS.map((plan) => ({
          "@type": "Offer",
          name: PLAN_LIMITS[plan].label,
          price: pricing.plans[plan].setup,
          priceCurrency: "EGP",
          url: `${origin}/pricing`,
        })),
      },
    ],
  };
  const ar = t.lang === "ar";
  const FAQ = faqs(t.lang === "ar", pricing);
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="ws-night fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#0F1829]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="WebSide home">
            <Wordmark variant="mono-white" className="text-2xl" />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            <Link href="/login" className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold text-white/80 transition hover:text-white">
              {t("Sign in")}
            </Link>
            <Link href="/signup" className="ws-btn-grad inline-flex h-10 items-center whitespace-nowrap rounded-xl px-4 text-sm font-semibold">
              {t("Start free")}
            </Link>
            <LangSwitch className="text-white/80 hover:text-white" />
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <Hero />

        {/* Who it's for — endless marquee */}
        <section aria-label="Sites you can build" className="overflow-hidden border-b border-line bg-surface py-6">
          <div className="ws-marquee gap-4" aria-hidden="true">
            {[...TYPES, ...TYPES].map(({ icon: Icon, label }, i) => (
              <span key={i} className="mr-4 inline-flex shrink-0 items-center gap-2.5 rounded-full border border-line bg-canvas px-5 py-2.5 text-sm font-semibold text-ink">
                <Icon className="h-4 w-4 text-copper" />
                {t(label)}
              </span>
            ))}
          </div>
          <p className="sr-only">{t("Build sites for businesses, portfolios, shops, restaurants, events, blogs, studios and communities.")}</p>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6" aria-labelledby="how">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 id="how" className="ws-h1 text-balance">
              {t("Easier than sending a message.")}
            </h2>
          </Reveal>
          <ol className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={0.08 * i}>
                <li className="ws-card-glow relative h-full overflow-hidden p-7">
                  <span
                    aria-hidden="true"
                    className="absolute -right-2 -top-6 select-none text-[9rem] font-black leading-none text-copper/8"
                  >
                    {s.n}
                  </span>
                  <span className="relative mb-5 grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold text-white" style={{ background: "var(--ws-grad)" }}>
                    {s.n}
                  </span>
                  <h3 className="relative text-xl font-semibold tracking-tight">{t(s.t)}</h3>
                  <p className="relative mt-2 text-[15px] leading-relaxed text-muted">{t(s.d)}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* AI agent */}
        <section className="ws-night relative overflow-hidden" aria-labelledby="agent">
          <div aria-hidden="true" className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-copper/30 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-24 sm:px-6 md:grid-cols-2">
            <Reveal>
              <h2 id="agent" className="ws-h1 text-balance text-white">{t("Just say what you want. The agent builds it.")}</h2>
              <p className="mt-4 max-w-lg text-white/75">
                {t("Describe your business and the agent writes every page in your words. Then keep chatting: add a booking form, change the colours, connect your keys. It edits the real site while you watch.")}
              </p>
              <ul className="mt-6 flex flex-col gap-2.5 text-[15px] text-white/90">
                {["Writes your texts in Arabic or English", "Adds sections, forms and lists on request", "Dynamic plan: builds forms that save to your database", "Design and motion stay exactly as the template made them"].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7FD6A8]" aria-hidden="true" />
                    {t(f)}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="ws-btn-grad mt-8 inline-flex h-12 items-center gap-2 rounded-xl px-6 font-semibold">
                <WandSparkles className="h-5 w-5" aria-hidden="true" />
                {t("Try it free")}
              </Link>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur" aria-hidden="true" dir="rtl">
                <div className="mb-3 ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-white/15 px-4 py-2.5 text-sm text-white">عندي مطعم في إسكندرية وعايز موقع فيه منيو وحجز طاولات</div>
                <div className="mb-3 mr-auto w-fit max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm text-white" style={{ background: "var(--ws-grad)" }}>تمام! كتبت الصفحة الرئيسية والمنيو بالعربي، وضفت فورم حجز بيحفظ الطلبات عندك.</div>
                <div className="mb-3 ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-white/15 px-4 py-2.5 text-sm text-white">خلّي اللون الأساسي أخضر وضيف قسم آراء العملاء</div>
                <div className="mr-auto w-fit max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm text-white" style={{ background: "var(--ws-grad)" }}>اتعمل. شوف المعاينة دلوقتي.</div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Bento */}
        <section className="border-y border-line bg-surface" aria-labelledby="why">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <Reveal className="mx-auto mb-14 max-w-2xl text-center">
              <h2 id="why" className="ws-h1 text-balance">
                {t("Everything you need. Nothing you don't.")}
              </h2>
            </Reveal>

            <div className="grid gap-5 md:grid-cols-6">
              <Reveal className="md:col-span-4">
                <article className="relative h-full overflow-hidden rounded-3xl p-8 text-white" style={{ background: "var(--ws-grad)" }}>
                  <div aria-hidden="true" className="ws-dots absolute inset-0 opacity-60" />
                  <WandSparkles className="relative mb-5 h-9 w-9" aria-hidden="true" />
                  <h3 className="relative max-w-sm text-2xl font-semibold tracking-tight">{t("A guide, not a blank page")}</h3>
                  <p className="relative mt-2 max-w-md text-white/85">
                    {t("One question at a time, with smart suggestions. If you can answer a message, you can build a website.")}
                  </p>
                  <div className="relative mt-7 flex flex-wrap gap-2" aria-hidden="true">
                    {(ar ? ["النوع", "الاسم", "الشكل", "التفاصيل", "الأقسام", "الإطلاق"] : ["Type", "Name", "Look", "Details", "Sections", "Launch"]).map((t, i) => (
                      <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                        <Check className="h-3.5 w-3.5" />
                        {i + 1}. {t}
                      </span>
                    ))}
                  </div>
                </article>
              </Reveal>

              <Reveal delay={0.08} className="md:col-span-2">
                <article className="h-full rounded-3xl border border-line bg-canvas p-8">
                  <div aria-hidden="true" className="mb-6 flex gap-2">
                    {["#E4502D", "#f2603f", "#1f8f63", "#1c7ed6", "#e0378a"].map((c) => (
                      <span key={c} className="h-9 w-9 rounded-full shadow-inner" style={{ background: c }} />
                    ))}
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight">{t("Colour in one tap")}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{t("Pick a palette and a mood. The whole site follows.")}</p>
                </article>
              </Reveal>

              <Reveal delay={0.04} className="md:col-span-2">
                <article className="h-full rounded-3xl border border-line bg-canvas p-8">
                  <div aria-hidden="true" className="mb-6 flex items-end gap-3 text-copper">
                    <Smartphone className="h-8 w-8" />
                    <Tablet className="h-10 w-10" />
                    <Monitor className="h-12 w-12" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight">{t("Looks right everywhere")}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{t("Phones, tablets and big screens, handled for you.")}</p>
                </article>
              </Reveal>

              <Reveal delay={0.12} className="md:col-span-4">
                <article className="relative h-full overflow-hidden rounded-3xl bg-ink p-8 text-white">
                  <div aria-hidden="true" className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-copper/40 blur-3xl" />
                  <ShieldCheck className="relative mb-5 h-9 w-9 text-[#7FA6D1]" aria-hidden="true" />
                  <h3 className="relative max-w-sm text-2xl font-semibold tracking-tight">{t("Checked before it goes live")}</h3>
                  <p className="relative mt-2 max-w-md text-white/75">
                    {t("Every version you submit is frozen and reviewed exactly as you made it. What we approve is exactly what you built.")}
                  </p>
                </article>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-24 sm:px-6" aria-labelledby="pricing-title">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 id="pricing-title" className="ws-h1 text-balance">
              {t("Pay once to build. Pay for hosting only if you publish.")}
            </h2>
            <p className="mt-4 text-muted">{t("One plan fee unlocks building and export; hosting is optional.")} {t("moving an existing site")} +{pricing.migrationFee}.</p>
          </Reveal>
          <PlanCards pr={pricing} t={t} />
          <div className="mx-auto max-w-6xl">
            <PricingExtras pr={pricing} ar={ar} />
            <CompareTable pr={pricing} t={t} />
          </div>
        </section>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
        <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6" aria-labelledby="faq">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
              }).replace(/</g, "\\u003c"),
            }}
          />
          <Reveal className="mb-8 text-center">
            <h2 id="faq" className="ws-h1 text-balance">
              {t.lang === "ar" ? "أسئلة بتتسأل قبل ما تبدأ" : "Questions people ask first"}
            </h2>
          </Reveal>
          <div className="divide-y divide-line rounded-3xl border border-line bg-surface shadow-ws-sm">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-6 py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-xl text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="pb-2 pt-2 text-[15px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="relative isolate overflow-hidden bg-[#152137]">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{ background: "radial-gradient(40rem 20rem at 80% 0%, rgba(253,107,71,0.28), transparent 60%)" }}
          />
          <Reveal className="relative z-10 mx-auto max-w-3xl px-4 py-28 text-center sm:px-6">
            <h2 className="ws-display text-balance text-white">
              {t("Your Web,")} <span className="text-[#FD6B47]">{t("Your Side.")}</span>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-lg text-white/70">
              {t("Free to start. No credit card. Just a few questions.")}
            </p>
            <Link
              href="/signup"
              className="mt-9 inline-flex h-14 items-center gap-2 rounded-2xl bg-[#FD6B47] px-9 text-base font-semibold text-white shadow-[0_10px_30px_-8px_rgba(253,107,71,0.7)] transition hover:bg-[#f25a35]"
            >
              {t("Build my site free")}
              <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Wordmark variant="mono-ink" compact />
          <SiteFooterLinks />
        </div>
      </footer>
    </div>
  );
}
