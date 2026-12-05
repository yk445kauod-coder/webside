import type { Metadata } from "next";

// Home page: the bilingual WebSide landing, served as one static document.
// Prices and plan facts come from the repo (src/lib/limits.ts, migration 00009, terms and pricing pages).
// Arabic is the default; the header button switches to English and remembers the choice.
// The root layout provides <html>, <body> and the app fonts.
const LANDING_MARKUP = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap">
<script>
(function () {
  var l = 'ar';
  try { if (localStorage.getItem('ws-lang') === 'en') l = 'en'; } catch (e) {}
  var r = document.documentElement;
  r.setAttribute('data-lang', l);
  r.lang = l;
  r.dir = l === 'ar' ? 'rtl' : 'ltr';
})();
</script>
<style>
:root {
  --bg: #000000;
  --surface: #0c0c0c;
  --surface-2: #151515;
  --ink: #ffffff;
  --muted: #bdbdbd;
  --line: #262626;
  --line-2: #3d3d3d;
  --accent: #FF6A00;
  --accent-hover: #ff8236;
  --on-accent: #000000;
  --radius: 18px;
  --gut: clamp(20px, 5vw, 48px);
  --font-en: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Arial, sans-serif;
  --font-ar: "IBM Plex Sans Arabic", "IBM Plex Sans", "Segoe UI", Tahoma, Arial, sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
html { font-size: clamp(16px, calc(14px + .25vw), 18px); scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } * { transition: none !important; } }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--font-en); line-height: 1.6; -webkit-font-smoothing: antialiased; overflow-x: hidden; }
html[data-lang="ar"] body { font-family: var(--font-ar); line-height: 1.85; }
img, svg { display: block; max-width: 100%; }
a { color: inherit; }
p, h1, h2, h3, ul, ol, figure { margin: 0; }
ul, ol { padding: 0; list-style: none; }
h1, h2, h3 { font-weight: 700; text-wrap: balance; overflow-wrap: anywhere; }
p { overflow-wrap: anywhere; }

/* Language: only the active language is shown. Before the script runs, Arabic is the default. */
html:not([data-lang]) [lang="en"], html[data-lang="ar"] [lang="en"] { display: none !important; }
html[data-lang="en"] [lang="ar"] { display: none !important; }
html[data-lang="en"] .eyebrow { text-transform: uppercase; letter-spacing: .12em; }
html[data-lang="en"] h1, html[data-lang="en"] h2 { letter-spacing: -.02em; }

:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; border-radius: 6px; }
.skip { position: absolute; inset-inline-start: 12px; top: -70px; z-index: 100; background: var(--accent); color: var(--on-accent); padding: 10px 16px; border-radius: 10px; text-decoration: none; font-weight: 600; }
.skip:focus { top: 12px; }
.wrap { width: min(100% - 2 * var(--gut), 1180px); margin-inline: auto; min-width: 0; }
.sec { padding-block: clamp(70px, 9vw, 120px); border-top: 1px solid var(--line); }
.sec-head { max-width: 760px; margin-bottom: clamp(36px, 5vw, 56px); }
.sec-head .lead { margin-top: 1rem; color: var(--muted); font-size: 1.08rem; }
.eyebrow { color: var(--accent); font-weight: 600; font-size: .9rem; margin-bottom: .9rem; }
.h2 { font-size: clamp(1.9rem, 1.2rem + 2.6vw, 3.1rem); line-height: 1.15; }
html[data-lang="ar"] .h2 { line-height: 1.35; }
.muted { color: var(--muted); }
.accent { color: var(--accent); }

/* Buttons */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; min-height: 50px; padding: 0 24px; border-radius: 12px; border: 1px solid transparent; font: inherit; font-weight: 600; text-decoration: none; cursor: pointer; text-align: center; transition: background-color .2s ease, border-color .2s ease, color .2s ease; }
.btn-primary { background: var(--accent); color: var(--on-accent); }
.btn-primary:hover { background: var(--accent-hover); }
.btn-ghost { border-color: var(--line-2); color: var(--ink); background: transparent; }
.btn-ghost:hover { border-color: var(--accent); color: var(--accent); }
.btn-sm { min-height: 40px; padding: 0 16px; font-size: .95rem; }
.btn-block { width: 100%; }

/* Header */
.site-head { position: sticky; top: 0; z-index: 20; background: rgba(0,0,0,.94); border-bottom: 1px solid var(--line); backdrop-filter: blur(6px); }
.bar { display: flex; align-items: center; gap: 14px; min-height: 72px; }
.brand { text-decoration: none; font-weight: 700; font-size: 1.5rem; letter-spacing: -.02em; direction: ltr; unicode-bidi: isolate; }
.brand .side { color: var(--accent); }
.nav { display: none; gap: 26px; margin-inline-start: 36px; }
.nav a, .foot-links a { text-decoration: none; color: var(--muted); font-size: .95rem; }
.nav a:hover, .foot-links a:hover { color: var(--ink); }
.head-actions { margin-inline-start: auto; display: flex; align-items: center; gap: 10px; }
.lang-btn { min-height: 40px; min-width: 76px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line-2); background: transparent; color: var(--ink); font: inherit; font-size: .95rem; font-weight: 600; cursor: pointer; }
.lang-btn:hover { border-color: var(--accent); color: var(--accent); }
.head-cta { display: none; }
.m-nav { position: relative; }
.m-nav summary { list-style: none; cursor: pointer; min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; border: 1px solid var(--line-2); border-radius: 10px; font-size: .95rem; font-weight: 600; }
.m-nav summary::-webkit-details-marker { display: none; }
.m-nav[open] summary { border-color: var(--accent); color: var(--accent); }
.m-panel { position: absolute; inset-inline-end: 0; top: calc(100% + 10px); width: min(300px, 86vw); padding: 12px; background: var(--surface-2); border: 1px solid var(--line-2); border-radius: 14px; display: grid; gap: 2px; }
.m-panel a { display: block; padding: 12px; border-radius: 10px; text-decoration: none; }
.m-panel a:hover { background: #222; color: var(--accent); }
@media (min-width: 900px) {
  .nav { display: flex; }
  .head-cta { display: inline-flex; }
  .m-nav { display: none; }
}

/* Hero */
.hero { padding-block: clamp(56px, 9vw, 120px) clamp(60px, 8vw, 100px); position: relative; }
.hero::before { content: ""; position: absolute; inset-inline: 0; top: 0; height: 6px; background: var(--accent); }
.hero h1 { font-size: clamp(2.3rem, 1.2rem + 4.8vw, 4.6rem); line-height: 1.08; max-width: 16ch; }
html[data-lang="ar"] .hero h1 { line-height: 1.3; max-width: 18ch; }
.hero .lead { margin-top: 1.4rem; color: var(--muted); font-size: clamp(1.05rem, .95rem + .5vw, 1.25rem); max-width: 60ch; }
.hero-actions { margin-top: 2.2rem; display: flex; flex-wrap: wrap; gap: 12px; }
.facts { margin-top: clamp(44px, 6vw, 72px); display: grid; gap: 14px; grid-template-columns: 1fr; }
.fact { border: 1px solid var(--line); border-radius: var(--radius); padding: 22px; background: var(--surface); min-width: 0; }
.fact strong { display: block; font-size: clamp(1.5rem, 1.1rem + 1.2vw, 2.1rem); color: var(--accent); line-height: 1.2; }
.fact span { display: block; margin-top: .4rem; color: var(--muted); font-size: .98rem; }
@media (min-width: 720px) { .facts { grid-template-columns: repeat(3, 1fr); } }

/* Cards */
.grid { display: grid; gap: 16px; grid-template-columns: 1fr; }
.card { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: clamp(22px, 2.6vw, 30px); min-width: 0; }
.card h3 { font-size: 1.18rem; }
.card p { margin-top: .6rem; color: var(--muted); }
.card .num { display: inline-flex; width: 36px; height: 36px; align-items: center; justify-content: center; border-radius: 10px; background: var(--accent); color: var(--on-accent); font-weight: 700; margin-bottom: 1rem; }
@media (min-width: 720px) { .grid-2 { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 980px) { .grid-3 { grid-template-columns: repeat(3, 1fr); } .grid-4 { grid-template-columns: repeat(4, 1fr); } }

/* Menu band */
.split { display: grid; gap: 40px; align-items: start; }
@media (min-width: 900px) { .split { grid-template-columns: 1fr 1fr; gap: 64px; } }
.checks { display: grid; gap: 14px; margin-top: 1.6rem; }
.checks li { display: flex; gap: 12px; align-items: flex-start; }
.checks li::before { content: ""; flex: none; width: 10px; height: 10px; margin-top: .6em; border-radius: 50%; background: var(--accent); }
.checks b { font-weight: 600; }
.menu-card { border: 1px solid var(--line-2); border-radius: 22px; background: var(--surface); padding: clamp(22px, 3vw, 34px); }
.menu-card h3 { font-size: 1.4rem; color: var(--accent); border-bottom: 1px solid var(--line-2); padding-bottom: .6rem; }
.menu-card ul { margin-top: 1rem; display: grid; gap: 14px; }
.menu-card li { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
.menu-card li .n { font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.menu-card li .dots { flex: 1; min-width: 12px; border-bottom: 1px dotted var(--line-2); transform: translateY(-4px); }
.menu-card li .p { font-weight: 600; white-space: nowrap; }
.menu-card .sub { margin-top: 1.2rem; color: var(--muted); font-size: .95rem; }

/* Steps */
.steps { display: grid; gap: 16px; grid-template-columns: 1fr; counter-reset: step; }
.step { position: relative; border-top: 3px solid var(--accent); padding-top: 22px; min-width: 0; }
.step .k { color: var(--accent); font-weight: 700; font-size: .9rem; }
.step h3 { font-size: 1.2rem; margin-top: .4rem; }
.step p { margin-top: .6rem; color: var(--muted); }
@media (min-width: 900px) { .steps { grid-template-columns: repeat(4, 1fr); gap: 24px; } }

/* Pricing */
.plans { display: grid; gap: 18px; grid-template-columns: 1fr; align-items: stretch; }
@media (min-width: 960px) { .plans { grid-template-columns: repeat(3, 1fr); } }
.plan { display: flex; flex-direction: column; border: 1px solid var(--line-2); border-radius: 22px; padding: clamp(24px, 3vw, 34px); background: var(--surface); min-width: 0; }
.plan.featured { border: 2px solid var(--accent); background: #120800; }
.plan .tag { align-self: flex-start; background: var(--accent); color: var(--on-accent); font-size: .8rem; font-weight: 700; padding: 4px 12px; border-radius: 999px; margin-bottom: 1rem; }
.plan h3 { font-size: 1.35rem; }
.plan .note { margin-top: .5rem; color: var(--muted); font-size: .98rem; min-height: 3.2em; }
.price { margin-top: 1.4rem; display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px; }
.price .from { color: var(--muted); font-size: .95rem; }
.price .big { font-size: clamp(2.2rem, 1.6rem + 2vw, 3rem); font-weight: 700; line-height: 1; }
.price .cur { color: var(--muted); font-size: .98rem; }
.price-monthly { margin-top: .6rem; color: var(--muted); }
.price-monthly b { color: var(--ink); font-weight: 600; }
.plan ul.inc { margin-top: 1.4rem; display: grid; gap: 10px; flex: 1; }
.plan ul.inc li { display: flex; gap: 10px; color: var(--ink); font-size: .98rem; }
.plan ul.inc li::before { content: "✓"; flex: none; color: var(--accent); font-weight: 700; }
.plan .btn { margin-top: 1.6rem; }
.extras { margin-top: 28px; display: grid; gap: 14px; grid-template-columns: 1fr; }
@media (min-width: 720px) { .extras { grid-template-columns: repeat(3, 1fr); } }
.extra { border: 1px solid var(--line); border-radius: 16px; padding: 20px; background: var(--surface); min-width: 0; }
.extra strong { display: block; font-size: 1.25rem; color: var(--accent); }
.extra span { display: block; margin-top: .3rem; color: var(--muted); font-size: .98rem; }
.pay-note { margin-top: 26px; color: var(--muted); font-size: .98rem; max-width: 80ch; }
.pay-note + .pay-note { margin-top: 10px; }

/* FAQ */
.faq { max-width: 860px; display: grid; gap: 12px; }
.faq details { border: 1px solid var(--line); border-radius: 16px; background: var(--surface); padding: 0 22px; }
.faq details[open] { border-color: var(--accent); }
.faq summary { cursor: pointer; list-style: none; min-height: 60px; display: flex; align-items: center; justify-content: space-between; gap: 16px; font-weight: 600; font-size: 1.05rem; }
.faq summary::-webkit-details-marker { display: none; }
.faq summary::after { content: "+"; flex: none; color: var(--accent); font-size: 1.5rem; line-height: 1; }
.faq details[open] summary::after { content: "−"; }
.faq .ans { padding-bottom: 20px; color: var(--muted); }
.faq summary:focus-visible { outline-offset: -3px; }

/* Final CTA */
.cta { border-top: 1px solid var(--line); padding-block: clamp(70px, 9vw, 110px); background: linear-gradient(180deg, #000 0%, #1a0b00 100%); text-align: center; }
.cta h2 { font-size: clamp(2rem, 1.2rem + 3vw, 3.4rem); line-height: 1.15; max-width: 22ch; margin-inline: auto; }
.cta p { margin: 1.1rem auto 0; color: var(--muted); max-width: 56ch; }
.cta .hero-actions { justify-content: center; }

/* Footer */
.site-foot { border-top: 1px solid var(--line); padding-block: 40px 48px; }
.foot { display: grid; gap: 26px; }
@media (min-width: 900px) { .foot { grid-template-columns: 1fr auto; align-items: center; } }
.foot-links { display: flex; flex-wrap: wrap; gap: 10px 22px; }
.foot-credit { color: var(--muted); font-size: .9rem; }
.foot-credit a { color: var(--accent); }
.small { color: var(--muted); font-size: .95rem; margin-top: .5rem; }
</style>

<a class="skip" href="#main"><span lang="ar">تخطي للمحتوى</span><span lang="en">Skip to content</span></a>

<header class="site-head" id="top">
  <div class="wrap bar">
    <a class="brand" href="#top" aria-label="WebSide"><span>Web</span><span class="side">Side</span></a>
    <nav class="nav" aria-label="Main">
      <a href="#features"><span lang="ar">المميزات</span><span lang="en">Features</span></a>
      <a href="#menus"><span lang="ar">المنيو</span><span lang="en">Menus</span></a>
      <a href="#how"><span lang="ar">إزاي بيشتغل</span><span lang="en">How it works</span></a>
      <a href="#pricing"><span lang="ar">الأسعار</span><span lang="en">Pricing</span></a>
      <a href="#faq"><span lang="ar">أسئلة شائعة</span><span lang="en">FAQ</span></a>
    </nav>
    <div class="head-actions">
      <button class="lang-btn" id="lang-toggle" type="button"><span lang="ar">English</span><span lang="en">عربي</span></button>
      <a class="btn btn-ghost btn-sm" href="/login"><span lang="ar">تسجيل الدخول</span><span lang="en">Sign in</span></a>
      <a class="btn btn-primary btn-sm head-cta" href="/signup"><span lang="ar">ابدأ موقعك</span><span lang="en">Start your site</span></a>
      <details class="m-nav">
        <summary><span lang="ar">القائمة</span><span lang="en">Menu</span></summary>
        <div class="m-panel">
          <a href="#features"><span lang="ar">المميزات</span><span lang="en">Features</span></a>
          <a href="#menus"><span lang="ar">المنيو</span><span lang="en">Menus</span></a>
          <a href="#how"><span lang="ar">إزاي بيشتغل</span><span lang="en">How it works</span></a>
          <a href="#pricing"><span lang="ar">الأسعار</span><span lang="en">Pricing</span></a>
          <a href="#faq"><span lang="ar">أسئلة شائعة</span><span lang="en">FAQ</span></a>
          <a href="/signup"><span lang="ar">ابدأ موقعك</span><span lang="en">Start your site</span></a>
        </div>
      </details>
    </div>
  </div>
</header>

<main id="main">

<section class="hero">
  <div class="wrap">
    <p class="eyebrow"><span lang="ar">الويب بتاعك. وانت في صفك.</span><span lang="en">Your web. Your side.</span></p>
    <h1>
      <span lang="ar">موقعك بالعربي والإنجليزي، من غير ما تكتب كود</span>
      <span lang="en">Your website in Arabic and English, without writing code</span>
    </h1>
    <p class="lead">
      <span lang="ar">ابنِ موقعك أو منيو الكافيه أو المطعم بنفسك في محرر بالسحب والإفلات. شوف المعاينة قبل ما تنشر، واحفظ نسخ من الموقع، وبعدين ابعته للمراجعة. كل الأسعار بالجنيه المصري ومكتوبة تحت.</span>
      <span lang="en">Build your site, or your café or restaurant menu, yourself in a drag-and-drop editor. Preview it before it goes live, save versions along the way, then send it for review. Every price in Egyptian pounds is listed below.</span>
    </p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/signup"><span lang="ar">ابدأ موقعك</span><span lang="en">Start your site</span></a>
      <a class="btn btn-ghost" href="#pricing"><span lang="ar">شوف الأسعار</span><span lang="en">See the prices</span></a>
    </div>
    <div class="facts">
      <div class="fact">
        <strong><span lang="ar">499 جنيه</span><span lang="en">EGP 499</span></strong>
        <span lang="ar">إعداد مرة واحدة لمنيو الكافيه أو المحل</span>
        <span lang="en">One-time setup for a café or shop menu</span>
      </div>
      <div class="fact">
        <strong><span lang="ar">49 جنيه في الشهر</span><span lang="en">EGP 49 a month</span></strong>
        <span lang="ar">الاشتراك الشهري لنفس الباقة</span>
        <span lang="en">Monthly fee for the same plan</span>
      </div>
      <div class="fact">
        <strong><span lang="ar">30 يوم</span><span lang="en">30 days</span></strong>
        <span lang="ar">مدة كل اشتراك، ويبدأ بعد اعتماد الدفع</span>
        <span lang="en">Length of each subscription, starting once payment is approved</span>
      </div>
    </div>
  </div>
</section>

<section class="sec" id="features" aria-labelledby="features-title">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow"><span lang="ar">المميزات</span><span lang="en">Features</span></p>
      <h2 class="h2" id="features-title"><span lang="ar">كل اللي محتاجه عشان موقعك يبان كويس على النت</span><span lang="en">Everything you need to look good online</span></h2>
    </div>
    <div class="grid grid-3">
      <article class="card">
        <span class="num" aria-hidden="true">1</span>
        <h3><span lang="ar">محرر بالسحب والإفلات</span><span lang="en">Drag-and-drop editor</span></h3>
        <p><span lang="ar">ضيف عناوين ونصوص وصور وأزرار وأسئلة شائعة وأرقام ومعرض صور وفورم تواصل، ورتبهم زي ما تحب.</span><span lang="en">Add headings, text, images, buttons, FAQ, numbers, a photo gallery and a contact form, and arrange them however you like.</span></p>
      </article>
      <article class="card">
        <span class="num" aria-hidden="true">2</span>
        <h3><span lang="ar">معاينة قبل النشر</span><span lang="en">Preview before publishing</span></h3>
        <p><span lang="ar">شوف الموقع زي ما هيظهر على الموبايل والكمبيوتر، واحفظ نسخة ثابتة كل ما تخلّص تعديل.</span><span lang="en">See the site the way it will look on phone and computer, and save a fixed version every time you finish an edit.</span></p>
      </article>
      <article class="card">
        <span class="num" aria-hidden="true">3</span>
        <h3><span lang="ar">عربي وإنجليزي في نفس الموقع</span><span lang="en">Arabic and English on the same site</span></h3>
        <p><span lang="ar">خطوط عربية وإنجليزية، واتجاه الصفحة بيتظبط تلقائي (من اليمين لليسار للعربي). وفيه حوالي 125 خط تختار منهم.</span><span lang="en">Arabic and English fonts, with the page direction set automatically (right to left for Arabic). About 125 fonts to choose from.</span></p>
      </article>
      <article class="card">
        <span class="num" aria-hidden="true">4</span>
        <h3><span lang="ar">قوالب بداية حسب نشاطك</span><span lang="en">Starter templates for your business</span></h3>
        <p><span lang="ar">أعمال، بورتفوليو، متجر، مطعم أو كافيه، فرح أو مناسبة، مدونة، وكالة، أو جمعية. وفيه 7 ألوان للموقع كله.</span><span lang="en">Business, portfolio, online shop, restaurant or café, event or wedding, personal or blog, agency, or nonprofit. Seven colour themes for the whole site.</span></p>
      </article>
      <article class="card">
        <span class="num" aria-hidden="true">5</span>
        <h3><span lang="ar">واتساب وQR وساعات العمل</span><span lang="en">WhatsApp, QR code and opening hours</span></h3>
        <p><span lang="ar">زرار واتساب، وكود QR للمنيو، وساعات العمل ظاهرة للزباين في أول الصفحة.</span><span lang="en">A WhatsApp button, a QR code for your menu, and your opening hours shown to customers.</span></p>
      </article>
      <article class="card">
        <span class="num" aria-hidden="true">6</span>
        <h3><span lang="ar">مراجعة قبل النشر</span><span lang="en">Review before it goes live</span></h3>
        <p><span lang="ar">لما تبعت الموقع للمراجعة، المراجعة بتكون على نفس النسخة اللي بعتها بالظبط.</span><span lang="en">When you send the site for review, the review is done on exactly the version you sent.</span></p>
      </article>
    </div>
  </div>
</section>

<section class="sec" id="menus" aria-labelledby="menus-title">
  <div class="wrap split">
    <div>
      <p class="eyebrow"><span lang="ar">المنيو والكتالوج</span><span lang="en">Menus and catalogues</span></p>
      <h2 class="h2" id="menus-title"><span lang="ar">منيو الكافيه والمطعم جاهز من أول يوم</span><span lang="en">A café or restaurant menu, ready from day one</span></h2>
      <p class="lead muted" style="margin-top:1rem"><span lang="ar">المنيو هو الأساس في WebSide. كل صنف ليه اسم وسعر وصورة، وتقدر تخفيه لو خلص، وترتب الأقسام زي ما تحب.</span><span lang="en">The menu is the core of WebSide. Each item has a name, price and photo, you can hide an item that is sold out, and you choose the order of the sections.</span></p>
      <ul class="checks">
        <li><span><span lang="ar"><b>أقسام وأصناف:</b> كل صنف ليه اسمه وسعره وصورته.</span><span lang="en"><b>Sections and items:</b> each item has its name, price and photo.</span></span></li>
        <li><span><span lang="ar"><b>4 طرق لعرض المنيو:</b> قائمة، أو شبكة بالصور، أو قائمة أسعار مضغوطة بعمودين، أو تبويبات لكل قسم.</span><span lang="en"><b>4 ways to show it:</b> a list, a photo grid, a compact two-column price list, or tabs per section.</span></span></li>
        <li><span><span lang="ar"><b>طلبات من المنيو:</b> الزباين يبعتوا طلبهم من المنيو المنشور، وتشوف الطلبات في لوحة التحكم وتصدّرها ملف CSV.</span><span lang="en"><b>Orders from the menu:</b> customers send their order from the published menu, you see it in your dashboard and can export it as a CSV file.</span></span></li>
      </ul>
    </div>
    <aside class="menu-card" aria-label="">
      <h3><span lang="ar">مثال على شكل المنيو</span><span lang="en">Example of a menu layout</span></h3>
      <ul>
        <li><span class="n"><span lang="ar">قسم القهوة</span><span lang="en">Coffee section</span></span><span class="dots"></span><span class="p"><span lang="ar">جنيه</span><span lang="en">EGP</span></span></li>
      </ul>
      <p class="sub"><span lang="ar">الأسماء والأسعار هنا للشكل بس. منيو موقعك هيتكتب بأصنافك وأسعارك انت.</span><span lang="en">Names and prices here are for illustration only. Your menu is filled in with your own items and prices.</span></p>
    </aside>
  </div>
</section>

<section class="sec" id="how" aria-labelledby="how-title">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow"><span lang="ar">إزاي بيشتغل</span><span lang="en">How it works</span></p>
      <h2 class="h2" id="how-title"><span lang="ar">أربع خطوات من الفكرة للموقع المنشور</span><span lang="en">Four steps from idea to published site</span></h2>
    </div>
    <ol class="steps">
      <li class="step">
        <span class="k">01</span>
        <h3><span lang="ar">اختار نوع موقعك</span><span lang="en">Pick your type of site</span></h3>
        <p><span lang="ar">ابدأ من قالب بداية يناسب نشاطك، وبعدين عدّل كل حاجة.</span><span lang="en">Start from a template that fits your business, then change anything you like.</span></p>
      </li>
      <li class="step">
        <span class="k">02</span>
        <h3><span lang="ar">عدّل وشوف المعاينة</span><span lang="en">Edit and preview</span></h3>
        <p><span lang="ar">النصوص والصور والألوان والخطوط، وشوف الموقع قبل ما يتنشر.</span><span lang="en">Text, images, colours and fonts. Check the site before anything goes live.</span></p>
      </li>
      <li class="step">
        <span class="k">03</span>
        <h3><span lang="ar">احفظ واطلب المراجعة</span><span lang="en">Save and request review</span></h3>
        <p><span lang="ar">النسخة اللي بتبعتها بتتحفظ كنسخة ثابتة، والمراجعة بتكون عليها.</span><span lang="en">The version you send is saved as a fixed copy, and the review is done on that copy.</span></p>
      </li>
      <li class="step">
        <span class="k">04</span>
        <h3><span lang="ar">الاعتماد والنشر</span><span lang="en">Approval and publishing</span></h3>
        <p><span lang="ar">بعد ما الموقع يتعتمد، فريقنا بينشره على الرابط.</span><span lang="en">Once the site is approved, our team publishes it at its address.</span></p>
      </li>
    </ol>
  </div>
</section>

<section class="sec" id="pricing" aria-labelledby="pricing-title">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow"><span lang="ar">الأسعار</span><span lang="en">Pricing</span></p>
      <h2 class="h2" id="pricing-title"><span lang="ar">الأسعار بالجنيه المصري</span><span lang="en">Prices in Egyptian pounds</span></h2>
      <p class="lead"><span lang="ar">ابني موقعك مجاناً، وبتدفع لما تنشر. مبلغ الإعداد مرة واحدة، وبعده اشتراك شهري.</span><span lang="en">Build for free, and pay when you go live. A one-time setup fee, then a monthly fee.</span></p>
    </div>
    <div class="plans">
      <article class="plan">
        <h3><span lang="ar">منيو وكتالوج</span><span lang="en">Menu and Catalogue</span></h3>
        <p class="note"><span lang="ar">للكافيهات والمطاعم والمحلات اللي عايزة منيو أو كتالوج على النت.</span><span lang="en">For cafés, restaurants and shops that need a menu or catalogue online.</span></p>
        <p class="price"><span class="big">499</span><span class="cur"><span lang="ar">جنيه إعداد لمرة واحدة</span><span lang="en">EGP one-time setup</span></span></p>
        <p class="price-monthly"><span lang="ar">بعدها <b>49 جنيه</b> في الشهر</span><span lang="en">Then <b>EGP 49</b> a month</span></p>
        <ul class="inc">
          <li><span lang="ar">لحد 3 صفحات</span><span lang="en">Up to 3 pages</span></li>
          <li><span lang="ar">لحد 80 بلوك في الصفحة</span><span lang="en">Up to 80 blocks per page</span></li>
          <li><span lang="ar">لحد 800 صنف في المنيو لكل صفحة</span><span lang="en">Up to 800 menu items per page</span></li>
          <li><span lang="ar">واتساب، وكود QR، وساعات العمل</span><span lang="en">WhatsApp, QR code and opening hours</span></li>
          <li><span lang="ar">طلبات من المنيو المنشور</span><span lang="en">Orders from the published menu</span></li>
        </ul>
        <a class="btn btn-ghost btn-block" href="/signup"><span lang="ar">ابدأ بالمنيو</span><span lang="en">Start with a menu</span></a>
      </article>
      <article class="plan featured">
        <span class="tag"><span lang="ar">الأكثر اختياراً</span><span lang="en">Most chosen</span></span>
        <h3><span lang="ar">موقع أعمال</span><span lang="en">Business Website</span></h3>
        <p class="note"><span lang="ar">موقع صغير لنشاطك، وليه عنوان خاص بيه.</span><span lang="en">A small business website with its own address.</span></p>
        <p class="price"><span class="big">999</span><span class="cur"><span lang="ar">جنيه إعداد لمرة واحدة</span><span lang="en">EGP one-time setup</span></span></p>
        <p class="price-monthly"><span lang="ar">بعدها <b>79 جنيه</b> في الشهر</span><span lang="en">Then <b>EGP 79</b> a month</span></p>
        <ul class="inc">
          <li><span lang="ar">لحد 5 صفحات</span><span lang="en">Up to 5 pages</span></li>
          <li><span lang="ar">لحد 120 بلوك في الصفحة</span><span lang="en">Up to 120 blocks per page</span></li>
          <li><span lang="ar">لحد 300 صنف في المنيو لكل صفحة</span><span lang="en">Up to 300 menu items per page</span></li>
          <li><span lang="ar">فورم تواصل، وأسئلة شائعة، ومعرض صور</span><span lang="en">Contact form, FAQ and photo gallery</span></li>
          <li><span lang="ar">تحريك وتصميم إضافي يضيفه فريقنا</span><span lang="en">Motion graphics added by our team</span></li>
        </ul>
        <a class="btn btn-primary btn-block" href="/signup"><span lang="ar">ابدأ موقع الأعمال</span><span lang="en">Start a business site</span></a>
      </article>
      <article class="plan">
        <h3><span lang="ar">كتالوج ديناميكي</span><span lang="en">Dynamic Catalogue</span></h3>
        <p class="note"><span lang="ar">لما تحتاج طلبات وقاعدة بيانات ولوحة تحكم.</span><span lang="en">When you need orders, a database and an admin panel.</span></p>
        <p class="price"><span class="from"><span lang="ar">من</span><span lang="en">from</span></span><span class="big">1,999</span><span class="cur"><span lang="ar">جنيه إعداد لمرة واحدة</span><span lang="en">EGP one-time setup</span></span></p>
        <p class="price-monthly"><span lang="ar">بعدها <b>149 جنيه</b> في الشهر</span><span lang="en">Then <b>EGP 149</b> a month</span></p>
        <ul class="inc">
          <li><span lang="ar">لحد 5 صفحات، ولحد 800 صنف في المنيو لكل صفحة</span><span lang="en">Up to 5 pages, up to 800 menu items per page</span></li>
          <li><span lang="ar">تعدل المنيو والطلبات بنفسك من لوحة تحكم</span><span lang="en">Edit your menu and orders yourself from a dashboard</span></li>
          <li><span lang="ar">قاعدة بيانات خاصة بيك: تربط حسابك الخاص، أو نجهزها لك</span><span lang="en">A private backend: connect your own, or we set it up for you</span></li>
          <li><span lang="ar">تصدير بياناتك في أي وقت</span><span lang="en">Export your data any time</span></li>
        </ul>
        <p class="muted" style="margin-top:1rem;font-size:.95rem"><span lang="ar">سعر الباك إند بيختلف حسب الخيارات، وتواصل معنا لو عايز تعرف السعر.</span><span lang="en">The backend price depends on the options you choose. Contact us for the exact price.</span></p>
        <a class="btn btn-ghost btn-block" href="/signup"><span lang="ar">ابدأ الكتالوج الديناميكي</span><span lang="en">Start a dynamic catalogue</span></a>
      </article>
    </div>
    <div class="extras" aria-label="">
      <div class="extra"><strong>250 <span lang="ar" style="display:inline;margin:0">جنيه</span><span lang="en" style="display:inline;margin:0">EGP</span></strong><span lang="ar">دومين خاص بيك، إضافة اختيارية</span><span lang="en">Your own domain, optional add-on</span></div>
      <div class="extra"><strong>600 <span lang="ar" style="display:inline;margin:0">جنيه</span><span lang="en" style="display:inline;margin:0">EGP</span></strong><span lang="ar">نقل موقع موجود عندك لينا</span><span lang="en">Moving an existing site to WebSide</span></div>
      <div class="extra"><strong>50 <span lang="ar" style="display:inline;margin:0">جنيه</span><span lang="en" style="display:inline;margin:0">EGP</span></strong><span lang="ar">طلب تعديل لاحق على الموقع</span><span lang="en">A later edit request on your site</span></div>
    </div>
    <p class="pay-note"><span lang="ar">لو تدفع سنة مقدماً، بناخد منك سنة ونديك شهرين مجاناً.</span><span lang="en">If you pay for a year upfront, you get 2 months free.</span></p>
    <p class="pay-note"><span lang="ar">الدفع حالياً يدوي: بتحوّل على الطريقة المعروضة في صفحة الاشتراكات (InstaPay أو محفظة أو تحويل بنكي)، والتفعيل بيتم بعد ما فريقنا يراجع التحويل.</span><span lang="en">Payment is manual for now: you transfer using the method shown on the subscription page (InstaPay, a mobile wallet or bank transfer), and activation happens after our team checks the transfer.</span></p>
    <p class="pay-note"><a href="/pricing"><span lang="ar">صفحة الأسعار الكاملة</span><span lang="en">Full pricing page</span></a></p>
  </div>
</section>

<section class="sec" id="faq" aria-labelledby="faq-title">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow"><span lang="ar">أسئلة شائعة</span><span lang="en">FAQ</span></p>
      <h2 class="h2" id="faq-title"><span lang="ar">إجابات على أكتر الأسئلة</span><span lang="en">Answers to the most common questions</span></h2>
    </div>
    <div class="faq">
      <details>
        <summary><span lang="ar">هل محتاج أعرف كود؟</span><span lang="en">Do I need to know how to code?</span></summary>
        <p class="ans"><span lang="ar">لأ. المحرر بالسحب والإفلات، وكل حاجة فيه بتتعدل من الشاشة.</span><span lang="en">No. The editor works by drag and drop, and everything is changed on screen.</span></p>
      </details>
      <details>
        <summary><span lang="ar">هل أقدر أستخدم العربي والإنجليزي في نفس الموقع؟</span><span lang="en">Can I use Arabic and English on the same site?</span></summary>
        <p class="ans"><span lang="ar">أيوه. الخطوط العربية والإنجليزية متاحة، والاتجاه بيتظبط حسب اللغة.</span><span lang="en">Yes. Arabic and English fonts are available, and the direction follows the language.</span></p>
      </details>
      <details>
        <summary><span lang="ar">الموقع بيتنشر إمتى؟</span><span lang="en">When does my site go live?</span></summary>
        <p class="ans"><span lang="ar">بعد ما تبعت النسخة للمراجعة وتتعتمد، فريقنا بينشره. الموقع مش بيتنشر من غير اعتماد.</span><span lang="en">After you send the version for review and it is approved, our team publishes it. A site is never published without approval.</span></p>
      </details>
      <details>
        <summary><span lang="ar">بأدفع إزاي؟</span><span lang="en">How do I pay?</span></summary>
        <p class="ans"><span lang="ar">الدفع حالياً بتحويل على الطريقة المعروضة في صفحة الاشتراكات، وبعدين التفعيل بيتم بعد مراجعة التحويل. الاشتراك مدته 30 يوم من تاريخ اعتماد التحويل.</span><span lang="en">For now you pay by transfer, using the method shown on the subscription page. Activation happens after we check the transfer. Each subscription lasts 30 days from the date the transfer is approved.</span></p>
      </details>
      <details>
        <summary><span lang="ar">هل فيه استرداد للفلوس؟</span><span lang="en">Can I get a refund?</span></summary>
        <p class="ans"><span lang="ar">بعد اعتماد الاشتراك وبدء المدة مفيش استرداد، إلا لو حصل خطأ من ناحيتنا. ابعتلنا وهنبص في الحالة.</span><span lang="en">Once a subscription is approved and its period has started, there is no refund, unless the mistake was on our side. Write to us and we will look at your case.</span></p>
      </details>
      <details>
        <summary><span lang="ar">أقدر أوقف الموقع أو أمسحه؟</span><span lang="en">Can I delete my site or close my account?</span></summary>
        <p class="ans"><span lang="ar">أيوه، تقدر تمسح موقعك أو حسابك في أي وقت. ولما الاشتراك ينتهي، تقدر تصدّر بياناتك أو توقف نشر الموقع.</span><span lang="en">Yes, you can delete your site or your account at any time. When a subscription ends, you can export your data or take the site offline.</span></p>
      </details>
      <details>
        <summary><span lang="ar">المحتوى بتاعي ملكي؟</span><span lang="en">Do I own my content?</span></summary>
        <p class="ans"><span lang="ar">أيوه. النصوص والصور اللي بتحطها في موقعك ملكك، وانت مسؤول إن عندك الحق تستخدمها.</span><span lang="en">Yes. The text and images you put on your site are yours, and you are responsible for having the right to use them.</span></p>
      </details>
    </div>
  </div>
</section>

<section class="cta" aria-labelledby="cta-title">
  <div class="wrap">
    <h2 id="cta-title"><span lang="ar">ابدأ موقعك النهارده</span><span lang="en">Start your site today</span></h2>
    <p><span lang="ar">سجّل حساب، واختار قالب، وابدأ التعديل. مفيش حاجة هتتنشر من غير مراجعة واعتماد.</span><span lang="en">Create an account, pick a template and start editing. Nothing goes live without review and approval.</span></p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/signup"><span lang="ar">ابدأ موقعك</span><span lang="en">Start your site</span></a>
      <a class="btn btn-ghost" href="/login"><span lang="ar">عندي حساب، ادخل</span><span lang="en">I have an account, sign in</span></a>
    </div>
  </div>
</section>

</main>

<footer class="site-foot">
  <div class="wrap foot">
    <div>
      <a class="brand" href="#top" aria-label="WebSide"><span>Web</span><span class="side">Side</span></a>
      <p class="small"><span lang="ar">الويب بتاعك. وانت في صفك.</span><span lang="en">Your web. Your side.</span></p>
    </div>
    <nav class="foot-links" aria-label="Footer">
      <a href="#pricing"><span lang="ar">الأسعار</span><span lang="en">Pricing</span></a>
      <a href="#faq"><span lang="ar">أسئلة شائعة</span><span lang="en">FAQ</span></a>
      <a href="/login"><span lang="ar">تسجيل الدخول</span><span lang="en">Sign in</span></a>
      <a href="/terms"><span lang="ar">الشروط</span><span lang="en">Terms</span></a>
      <a href="/privacy"><span lang="ar">الخصوصية</span><span lang="en">Privacy</span></a>
    </nav>
    <p class="foot-credit">
      <span lang="ar">© 2026 WebSide. صنع بواسطة <a href="https://egytronic.pages.dev/" rel="noopener">Egytronic</a>.</span>
      <span lang="en">© 2026 WebSide. Made by <a href="https://egytronic.pages.dev/" rel="noopener">Egytronic</a>.</span>
    </p>
  </div>
</footer>

<script>
(function () {
  var root = document.documentElement;
  var btn = document.getElementById('lang-toggle');
  var titles = { ar: 'WebSide — موقعك بالعربي والإنجليزي', en: 'WebSide — Your website in Arabic and English' };
  var descs = {
    ar: 'ابنِ موقعك أو منيو الكافيه والمطعم بنفسك. أسعار واضحة بالجنيه المصري.',
    en: 'Build your site or your café or restaurant menu yourself. Clear prices in Egyptian pounds.'
  };

  function setLang(l, save) {
    root.setAttribute('data-lang', l);
    root.lang = l;
    root.dir = l === 'ar' ? 'rtl' : 'ltr';
    document.title = titles[l];
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute('content', descs[l]);
    btn.setAttribute('aria-label', l === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    if (save) { try { localStorage.setItem('ws-lang', l); } catch (e) {} }
  }

  var current = root.getAttribute('data-lang') === 'en' ? 'en' : 'ar';
  setLang(current, false);

  btn.addEventListener('click', function () {
    setLang(root.getAttribute('data-lang') === 'en' ? 'ar' : 'en', true);
  });

  document.querySelectorAll('.m-panel a').forEach(function (a) {
    a.addEventListener('click', function () {
      var d = a.closest('details');
      if (d) d.open = false;
    });
  });
})();
</script>
`;

export const metadata: Metadata = {
  title: { absolute: "WebSide — موقعك بالعربي والإنجليزي" },
  description: "ابنِ موقعك أو منيو الكافيه والمطعم بنفسك. أسعار واضحة بالجنيه المصري. Build your site or menu yourself, with clear prices in EGP.",
  openGraph: {
    title: "WebSide — Your web. Your side.",
    description: "ابنِ موقعك بنفسك. Build your website yourself, in Arabic or English.",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

export default function LandingPage() {
  return <div dangerouslySetInnerHTML={{ __html: LANDING_MARKUP }} />;
}
