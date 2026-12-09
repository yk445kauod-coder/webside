// Business-plan templates: original, hand-built one-file pages with a distinct design system each.
// Motion = tiny scroll-reveal kit (no library); 3D = Three.js loaded from a CDN inside the page, with a graceful fallback.
// Colours live on :root as hex so the editor's colour controls work. No prices, phones, emails or reviews (the scrub rules apply).

export const BUSINESS_KEYS = ["biz-aurora", "biz-orbit", "biz-tonal", "biz-shadcn", "biz-atelier"] as const;
export const isBusinessKey = (k: unknown): boolean => typeof k === "string" && (BUSINESS_KEYS as readonly string[]).includes(k);

export const BUSINESS_CATALOG = [
  { key: "biz-aurora", name: "Aurora", nameAr: "أورورا (زجاجي ثلاثي الأبعاد)", system: "Glassmorphism + Three.js" },
  { key: "biz-orbit", name: "Orbit", nameAr: "أوربت (إطلاق منتج)", system: "Apple-style + Three.js" },
  { key: "biz-tonal", name: "Tonal", nameAr: "تونال (هوية شخصية)", system: "Material You" },
  { key: "biz-shadcn", name: "Slate", nameAr: "سليت (SaaS هادئ)", system: "shadcn / Tailwind" },
  { key: "biz-atelier", name: "Atelier", nameAr: "أتيليه (استوديو راقي)", system: "Editorial realism" },
] as const;

const REVEAL_CSS = `.js [data-rv]{opacity:0;transform:translateY(26px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}.js [data-rv].in{opacity:1;transform:none}@media(prefers-reduced-motion:reduce){.js [data-rv]{opacity:1;transform:none;transition:none}}`;
const REVEAL_JS = `<script>(function(){var e=[].slice.call(document.querySelectorAll('[data-rv]'));if(!('IntersectionObserver'in window)){e.forEach(function(x){x.classList.add('in')});return}var o=new IntersectionObserver(function(l){l.forEach(function(i){if(i.isIntersecting){i.target.classList.add('in');o.unobserve(i.target)}})},{threshold:.12});e.forEach(function(x,i){x.style.transitionDelay=(i%4)*70+'ms';o.observe(x)})})()</script>`;
const JS_FLAG = `<script>document.documentElement.className+=' js'</script>`;

type Kind = "wire" | "knot" | "points";
const SETUP: Record<Kind, (c: string) => string> = {
  wire: (c) => `const obj=new T.Mesh(new T.IcosahedronGeometry(1.9,1),new T.MeshBasicMaterial({color:${c},wireframe:true,transparent:true,opacity:.6}));s.add(obj);const o2=new T.Mesh(new T.IcosahedronGeometry(1.1,0),new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.35}));obj.add(o2);`,
  knot: (c) => `s.add(new T.AmbientLight(0xffffff,.7));const d=new T.DirectionalLight(0xffffff,2.2);d.position.set(3,4,5);s.add(d);const obj=new T.Mesh(new T.TorusKnotGeometry(1.15,.36,200,28),new T.MeshStandardMaterial({color:${c},metalness:.75,roughness:.22}));s.add(obj);`,
  points: (c) => `const n=1400,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*6.283,v=Math.acos(2*Math.random()-1),r=2+Math.random()*.9;p[i*3]=r*Math.sin(v)*Math.cos(u);p[i*3+1]=r*Math.sin(v)*Math.sin(u);p[i*3+2]=r*Math.cos(v)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const obj=new T.Points(g,new T.PointsMaterial({color:${c},size:.035}));s.add(obj);`,
};

/** Three.js scene on <canvas id="gl">. Falls back silently (canvas removed) if WebGL or the CDN is unavailable. */
export function threeScript(kind: Kind, color: string): string {
  return `<script type="module">
const c=document.getElementById('gl');
try{
const T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
const r=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true});
r.setPixelRatio(Math.min(devicePixelRatio,2));
const s=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,100);cam.position.z=5.2;
${SETUP[kind](color)}
function size(){const w=c.clientWidth||1,h=c.clientHeight||1;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
size();addEventListener('resize',size);
let mx=0,my=0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function loop(t){obj.rotation.y=t/5000+mx*.9;obj.rotation.x=t/7000+my*.6;r.render(s,cam);if(!calm)requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}catch(e){c&&c.remove()}
</script>`;
}

const meta = (title: string, theme: string) =>
  `<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><meta name="description" content="${title}"><meta name="theme-color" content="${theme}">`;

const AURORA = `<!DOCTYPE html><html lang="en"><head>${meta("Aurora Studio | Aurora", "#0B0B1A")}${JS_FLAG}<style>
:root{--h:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;--b:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;--bg:#0B0B1A;--card:#16162C;--ink:#F4F4FF;--mute:#A5A5C8;--a1:#7C5CFF;--a2:#22D3EE;--ln:#2A2A4A}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 var(--b)}
a{color:inherit;text-decoration:none}.wrap{max-width:1120px;margin:0 auto;padding:0 22px}
header{position:sticky;top:0;z-index:20;backdrop-filter:blur(16px);background:rgba(11,11,26,.55);border-bottom:1px solid var(--ln)}
header .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}.logo{font-weight:800;letter-spacing:.02em}.logo i{display:inline-block;width:12px;height:12px;border-radius:50%;background:linear-gradient(135deg,var(--a1),var(--a2));margin-inline-end:8px}
nav{display:flex;gap:22px;color:var(--mute);font-size:15px}
.btn{display:inline-block;padding:12px 22px;border-radius:999px;background:linear-gradient(135deg,var(--a1),var(--a2));color:#fff;font-weight:700;box-shadow:0 10px 40px -10px var(--a1)}.btn.ghost{background:transparent;border:1px solid var(--ln);box-shadow:none}
#hero{position:relative;min-height:88vh;display:grid;align-items:center;overflow:hidden}
#gl{position:absolute;inset:0;width:100%;height:100%;opacity:.9}
#hero .wrap{position:relative;z-index:1}#hero h1{font-size:clamp(40px,7vw,84px);line-height:1.04;margin:14px 0;max-width:12ch;background:linear-gradient(120deg,#fff,var(--a2));-webkit-background-clip:text;background-clip:text;color:transparent}
#hero p{max-width:46ch;color:var(--mute);font-size:19px}.tag{display:inline-block;padding:6px 14px;border:1px solid var(--ln);border-radius:999px;color:var(--a2);font-size:13px;background:rgba(124,92,255,.1)}
.row{display:flex;gap:12px;flex-wrap:wrap;margin-top:26px}
section.blk{padding:84px 0}h2{font-size:clamp(28px,4vw,44px);margin:0 0 12px}.lead{color:var(--mute);max-width:56ch}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:34px}
.glass{padding:26px;border-radius:22px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(14px);box-shadow:0 20px 60px -30px #000}
.glass h3{margin:12px 0 6px}.glass p{margin:0;color:var(--mute)}.ic{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,var(--a1),var(--a2))}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:18px;text-align:center}.stats b{display:block;font-size:44px;background:linear-gradient(120deg,var(--a1),var(--a2));-webkit-background-clip:text;background-clip:text;color:transparent}
.cta{text-align:center;padding:60px 22px;border-radius:30px;background:radial-gradient(circle at 30% 0,rgba(124,92,255,.35),transparent 60%),var(--card);border:1px solid var(--ln)}
footer{padding:38px 0;color:var(--mute);border-top:1px solid var(--ln);text-align:center;font-size:14px}
@media(max-width:700px){nav{display:none}}
h1,h2,h3,h4{font-family:var(--h)}
${REVEAL_CSS}</style></head><body>
<header><div class="wrap"><a class="logo" href="#hero"><i></i>Aurora</a><nav><a href="#features">Features</a><a href="#process">Process</a><a href="#contact">Contact</a></nav><a class="btn" href="#contact">Get started</a></div></header>
<section id="hero"><canvas id="gl"></canvas><div class="wrap"><span class="tag">New · Built for ambitious teams</span><h1>Ideas that glow in the dark</h1><p>We design and build digital products that feel alive. Smooth, fast and unmistakably yours.</p><div class="row"><a class="btn" href="#contact">Start a project</a><a class="btn ghost" href="#features">See what we do</a></div></div></section>
<section class="blk" id="features"><div class="wrap"><div data-rv><h2>Everything your brand needs</h2><p class="lead">From the first sketch to the final launch, one team takes care of every detail.</p></div>
<div class="grid"><div class="glass" data-rv><div class="ic">✦</div><h3>Brand identity</h3><p>A clear look and voice that people remember at first sight.</p></div><div class="glass" data-rv><div class="ic">◆</div><h3>Websites &amp; apps</h3><p>Fast, accessible and beautiful on every screen size.</p></div><div class="glass" data-rv><div class="ic">●</div><h3>Motion &amp; 3D</h3><p>Interactive scenes and animation that turn visitors into fans.</p></div></div></div></section>
<section class="blk" id="process"><div class="wrap"><div class="stats"><div data-rv><b>120+</b>Projects delivered</div><div data-rv><b>8</b>Years of craft</div><div data-rv><b>98%</b>Happy clients</div><div data-rv><b>24/7</b>Support</div></div></div></section>
<section class="blk" id="contact"><div class="wrap"><div class="cta" data-rv><h2>Ready to build something remarkable?</h2><p class="lead" style="margin:0 auto 22px">Tell us about your idea and we will get back to you within a day.</p><a class="btn" href="#hero">Talk to us</a></div></div></section>
<footer><div class="wrap">© Aurora Studio. All rights reserved.</div></footer>
${threeScript("wire", "0x7c5cff")}${REVEAL_JS}</body></html>`;

const ORBIT = `<!DOCTYPE html><html lang="en"><head>${meta("Orbit One | Orbit", "#000000")}${JS_FLAG}<style>
:root{--h:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Tahoma,sans-serif;--b:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Tahoma,sans-serif;--bg:#000000;--card:#111113;--ink:#F5F5F7;--mute:#86868B;--ac:#2997FF;--ln:#232326}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 var(--b)}
a{color:inherit;text-decoration:none}.wrap{max-width:1040px;margin:0 auto;padding:0 22px}
header{position:sticky;top:0;z-index:20;background:rgba(0,0,0,.72);backdrop-filter:saturate(180%) blur(20px)}header .wrap{display:flex;justify-content:space-between;align-items:center;height:48px;font-size:13px}header nav{display:flex;gap:26px;color:#d2d2d7}
#hero{position:relative;text-align:center;padding:90px 0 0;overflow:hidden}#hero h1{font-size:clamp(46px,9vw,104px);letter-spacing:-.035em;line-height:1;margin:10px 0}
#hero p.sub{font-size:clamp(19px,2.6vw,28px);color:var(--mute);margin:0 auto 22px;max-width:30ch}.links{display:flex;gap:26px;justify-content:center;font-size:20px;color:var(--ac)}.links a:after{content:" ›"}
.stage{position:relative;height:min(62vh,560px)}#gl{position:absolute;inset:0;width:100%;height:100%}
.band{padding:110px 0;text-align:center}.band h2{font-size:clamp(34px,6vw,68px);letter-spacing:-.03em;line-height:1.05;margin:0 0 16px}.band p{color:var(--mute);font-size:21px;max-width:34ch;margin:0 auto}
.tiles{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}.tile{background:var(--card);border-radius:28px;padding:44px 32px;min-height:300px;display:flex;flex-direction:column;justify-content:flex-end;text-align:start;border:1px solid var(--ln)}
.tile h3{font-size:30px;letter-spacing:-.02em;margin:0 0 8px}.tile p{margin:0;color:var(--mute)}.tile b{font-size:64px;letter-spacing:-.04em;background:linear-gradient(180deg,#fff,#6e6e73);-webkit-background-clip:text;background-clip:text;color:transparent}
.pill{display:inline-block;margin-top:26px;background:var(--ac);color:#fff;padding:13px 28px;border-radius:999px;font-weight:600}
footer{padding:30px 0;color:var(--mute);font-size:13px;border-top:1px solid var(--ln);text-align:center}@media(max-width:700px){header nav{display:none}}
h1,h2,h3,h4{font-family:var(--h)}
${REVEAL_CSS}</style></head><body>
<header><div class="wrap"><a href="#hero"><b>Orbit</b></a><nav><a href="#why">Why Orbit</a><a href="#specs">Details</a><a href="#buy">Get it</a></nav><a href="#buy" style="color:var(--ac)">Buy</a></div></header>
<section id="hero"><div class="wrap" data-rv><h1>Meet Orbit One.</h1><p class="sub">Designed around you. Built to last.</p><div class="links"><a href="#why">Learn more</a><a href="#buy">Order now</a></div></div><div class="stage"><canvas id="gl"></canvas></div></section>
<section class="band" id="why"><div class="wrap" data-rv><h2>Beautifully simple. Seriously powerful.</h2><p>Every curve and every detail has a reason to exist.</p></div></section>
<section class="band" id="specs" style="padding-top:0"><div class="wrap"><div class="tiles"><div class="tile" data-rv><b>2×</b><h3>Faster</h3><p>Smooth performance in everything you do.</p></div><div class="tile" data-rv><b>48h</b><h3>All-day energy</h3><p>Lasts through your busiest days and beyond.</p></div><div class="tile" data-rv><b>100%</b><h3>Recycled materials</h3><p>Better for you and better for the planet.</p></div></div></div></section>
<section class="band" id="buy"><div class="wrap" data-rv><h2>Ready when you are.</h2><p>Choose yours today and see the difference.</p><a class="pill" href="#hero">Order now</a></div></section>
<footer><div class="wrap">© Orbit. All rights reserved.</div></footer>
${threeScript("knot", "0x9aa7ff")}${REVEAL_JS}</body></html>`;

const TONAL = `<!DOCTYPE html><html lang="en"><head>${meta("Noor Tonal | Noor", "#FEF7FF")}${JS_FLAG}<style>
:root{--h:"Google Sans","Segoe UI",Roboto,Tahoma,system-ui,sans-serif;--b:"Google Sans","Segoe UI",Roboto,Tahoma,system-ui,sans-serif;--bg:#FEF7FF;--sf:#F3EDF7;--sf2:#E7E0EC;--pri:#6750A4;--onpri:#FFFFFF;--pc:#EADDFF;--sec:#625B71;--tc:#FFD8E4;--ink:#1D1B20;--mute:#49454F}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 var(--b)}
a{color:inherit;text-decoration:none}.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
header{position:sticky;top:0;z-index:20;background:var(--bg)}header .wrap{display:flex;align-items:center;justify-content:space-between;height:68px}.logo{font-weight:700;font-size:20px;color:var(--pri)}
nav{display:flex;gap:6px}nav a{padding:10px 18px;border-radius:999px;color:var(--mute);font-weight:500}nav a:hover{background:var(--sf)}
.btn{display:inline-block;padding:14px 28px;border-radius:999px;background:var(--pri);color:var(--onpri);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.2)}.btn.tonal{background:var(--pc);color:#21005D;box-shadow:none}
#hero{padding:60px 0}#hero .wrap{display:grid;gap:40px;grid-template-columns:1.2fr 1fr;align-items:center}#hero h1{font-size:clamp(40px,6vw,72px);line-height:1.05;margin:0 0 16px;letter-spacing:-.02em}#hero p{color:var(--mute);font-size:19px;max-width:44ch}
.row{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}
.blob{aspect-ratio:1;background:linear-gradient(135deg,var(--pc),var(--tc));animation:morph 9s ease-in-out infinite;display:grid;place-items:center;font-size:96px}
@keyframes morph{0%,100%{border-radius:62% 38% 46% 54%/60% 44% 56% 40%}50%{border-radius:38% 62% 56% 44%/44% 60% 40% 56%}}
section.blk{padding:64px 0}h2{font-size:clamp(28px,4vw,42px);margin:0 0 10px;letter-spacing:-.01em}.lead{color:var(--mute);max-width:56ch}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));margin-top:30px}.card{background:var(--sf);border-radius:28px;padding:28px}.card:nth-child(2){background:var(--pc)}.card:nth-child(3){background:var(--tc)}
.card h3{margin:0 0 6px;font-size:22px}.card p{margin:0;color:var(--mute)}.chip{display:inline-block;padding:6px 14px;border-radius:10px;background:var(--sf2);font-size:14px;margin:6px 6px 0 0}
.about{background:var(--sf);border-radius:36px;padding:44px}footer{padding:34px 0;text-align:center;color:var(--mute);font-size:14px}
@media(max-width:760px){#hero .wrap{grid-template-columns:1fr}nav{display:none}.blob{max-width:320px;margin:auto}}
h1,h2,h3,h4{font-family:var(--h)}
${REVEAL_CSS}</style></head><body>
<header><div class="wrap"><a class="logo" href="#hero">Noor</a><nav><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a></nav><a class="btn" href="#contact">Hire me</a></div></header>
<section id="hero"><div class="wrap"><div data-rv><h1>Hello, I design things that feel good to use.</h1><p>Independent designer crafting calm, colourful interfaces and brands with warmth and personality.</p><div class="row"><a class="btn" href="#work">View my work</a><a class="btn tonal" href="#about">About me</a></div></div><div class="blob" data-rv>✿</div></div></section>
<section class="blk" id="work"><div class="wrap"><div data-rv><h2>Selected work</h2><p class="lead">A few projects I am proud of, made with great clients.</p></div><div class="grid"><div class="card" data-rv><h3>Brand refresh</h3><p>A friendly new identity with colour and character.</p></div><div class="card" data-rv><h3>Mobile app</h3><p>A simple experience that people use every day.</p></div><div class="card" data-rv><h3>Website redesign</h3><p>Clear, fast and welcoming on any device.</p></div></div></div></section>
<section class="blk" id="about"><div class="wrap"><div class="about" data-rv><h2>A little about me</h2><p class="lead">I believe good design is thoughtful, inclusive and a little bit joyful. I work closely with small teams to turn ideas into polished products.</p><span class="chip">Branding</span><span class="chip">UI design</span><span class="chip">Prototyping</span><span class="chip">Illustration</span></div></div></section>
<section class="blk" id="contact"><div class="wrap" style="text-align:center" data-rv><h2>Let us make something lovely</h2><p class="lead" style="margin:0 auto 22px">Have a project in mind? I would love to hear about it.</p><a class="btn" href="#hero">Say hello</a></div></section>
<footer><div class="wrap">© Noor. Made with care.</div></footer>
${REVEAL_JS}</body></html>`;

const SLATE = `<!DOCTYPE html><html lang="en"><head>${meta("Slate Software | Slate", "#FFFFFF")}${JS_FLAG}<style>
:root{--h:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;--b:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;--bg:#FFFFFF;--fg:#09090B;--mute:#71717A;--card:#FAFAFA;--ln:#E4E4E7;--pri:#18181B;--onpri:#FAFAFA;--acc:#2563EB}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.65 var(--b)}
a{color:inherit;text-decoration:none}.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.85);backdrop-filter:blur(10px);border-bottom:1px solid var(--ln)}header .wrap{display:flex;align-items:center;justify-content:space-between;height:60px}.logo{font-weight:700;display:flex;gap:8px;align-items:center}.logo i{width:20px;height:20px;border-radius:6px;background:var(--pri)}
nav{display:flex;gap:24px;color:var(--mute);font-size:14px}.btn{display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:8px;background:var(--pri);color:var(--onpri);font-weight:500;font-size:14px}.btn.out{background:var(--bg);color:var(--fg);border:1px solid var(--ln)}
#hero{padding:96px 0 72px;text-align:center}.badge{display:inline-block;border:1px solid var(--ln);border-radius:999px;padding:4px 14px;font-size:13px;color:var(--mute);background:var(--card)}
#hero h1{font-size:clamp(38px,6.5vw,68px);letter-spacing:-.04em;line-height:1.05;margin:20px auto 16px;max-width:16ch}#hero p{color:var(--mute);font-size:18px;max-width:52ch;margin:0 auto}.row{display:flex;gap:10px;justify-content:center;margin-top:28px;flex-wrap:wrap}
.shot{margin:56px auto 0;max-width:900px;border:1px solid var(--ln);border-radius:14px;background:var(--card);box-shadow:0 30px 60px -30px rgba(0,0,0,.25);overflow:hidden}.bar{display:flex;gap:6px;padding:12px;border-bottom:1px solid var(--ln)}.bar i{width:10px;height:10px;border-radius:50%;background:var(--ln)}
.body{display:grid;grid-template-columns:160px 1fr;min-height:240px}.side{border-inline-end:1px solid var(--ln);padding:14px;display:grid;gap:8px;align-content:start}.side b{height:10px;border-radius:4px;background:var(--ln)}.main{padding:20px;display:grid;gap:12px;align-content:start}.main b{height:14px;border-radius:4px;background:var(--ln)}.main b:nth-child(1){width:40%;background:var(--acc);opacity:.7}.main b:nth-child(2){width:90%}.main b:nth-child(3){width:75%}
section.blk{padding:72px 0;border-top:1px solid var(--ln)}h2{font-size:clamp(26px,3.6vw,36px);letter-spacing:-.03em;margin:0 0 8px}.lead{color:var(--mute);max-width:54ch;margin:0}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));margin-top:32px}.card{border:1px solid var(--ln);border-radius:12px;padding:22px;background:var(--bg)}.card h3{margin:10px 0 4px;font-size:16px}.card p{margin:0;color:var(--mute)}.ico{width:36px;height:36px;border-radius:8px;border:1px solid var(--ln);display:grid;place-items:center;background:var(--card)}
details{border-bottom:1px solid var(--ln);padding:16px 0}summary{cursor:pointer;font-weight:600;list-style:none;display:flex;justify-content:space-between}summary:after{content:"+";color:var(--mute)}details[open] summary:after{content:"–"}details p{color:var(--mute);margin:10px 0 0}
footer{padding:36px 0;border-top:1px solid var(--ln);color:var(--mute);font-size:14px;text-align:center}@media(max-width:700px){nav{display:none}.body{grid-template-columns:1fr}.side{display:none}}
h1,h2,h3,h4{font-family:var(--h)}
${REVEAL_CSS}</style></head><body>
<header><div class="wrap"><a class="logo" href="#hero"><i></i>Slate</a><nav><a href="#features">Features</a><a href="#faq">FAQ</a><a href="#start">Contact</a></nav><a class="btn" href="#start">Get started</a></div></header>
<section id="hero"><div class="wrap"><span class="badge" data-rv>Now available for every team</span><h1 data-rv>Ship better software, faster.</h1><p data-rv>A calm, powerful workspace that helps your team plan, build and launch without the noise.</p><div class="row" data-rv><a class="btn" href="#start">Start for free</a><a class="btn out" href="#features">Learn more</a></div><div class="shot" data-rv><div class="bar"><i></i><i></i><i></i></div><div class="body"><div class="side"><b></b><b></b><b></b><b></b></div><div class="main"><b></b><b></b><b></b></div></div></div></div></section>
<section class="blk" id="features"><div class="wrap"><div data-rv><h2>Everything you need, nothing you do not</h2><p class="lead">Thoughtful features that stay out of your way and keep everyone aligned.</p></div><div class="grid"><div class="card" data-rv><div class="ico">⚡</div><h3>Lightning fast</h3><p>Instant search and snappy interactions across the product.</p></div><div class="card" data-rv><div class="ico">🔒</div><h3>Secure by default</h3><p>Sensible permissions and privacy built in from day one.</p></div><div class="card" data-rv><div class="ico">🧩</div><h3>Works with your tools</h3><p>Connect the apps your team already uses and loves.</p></div></div></div></section>
<section class="blk" id="faq"><div class="wrap"><div data-rv><h2>Frequently asked questions</h2></div><div style="margin-top:18px" data-rv><details open><summary>How do I get started?</summary><p>Create an account, invite your team and you are ready to go in minutes.</p></details><details><summary>Can I change my plan later?</summary><p>Yes. You can upgrade or downgrade whenever your needs change.</p></details><details><summary>Do you offer support?</summary><p>Our friendly team is always here to help you succeed.</p></details></div></div></section>
<section class="blk" id="start"><div class="wrap" style="text-align:center" data-rv><h2>Start building today</h2><p class="lead" style="margin:0 auto 22px">Join the teams that already work in a calmer way.</p><a class="btn" href="#hero">Get started</a></div></section>
<footer><div class="wrap">© Slate Software. All rights reserved.</div></footer>
${REVEAL_JS}</body></html>`;

const ATELIER = `<!DOCTYPE html><html lang="en"><head>${meta("Atelier Lumen | Lumen", "#F3EEE7")}${JS_FLAG}<style>
:root{--h:Georgia,"Times New Roman","Noto Naskh Arabic",serif;--b:Georgia,"Times New Roman","Noto Naskh Arabic",serif;--bg:#F3EEE7;--paper:#FBF8F3;--ink:#1F1B16;--mute:#6F665B;--gold:#A67C37;--ln:#DDD3C4;--dark:#17130F}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 var(--b)}
a{color:inherit;text-decoration:none}.wrap{max-width:1120px;margin:0 auto;padding:0 24px}
body:before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.07;z-index:50;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
header{position:absolute;inset:0 0 auto 0;z-index:10;color:#fff}header .wrap{display:flex;justify-content:space-between;align-items:center;height:84px}.logo{font-size:22px;letter-spacing:.3em;text-transform:uppercase}nav{display:flex;gap:30px;font:13px system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase}
#hero{position:relative;min-height:100vh;display:grid;align-items:end;color:#fff;background:radial-gradient(120% 90% at 70% 20%,#6b4d2a 0,#2a1f14 45%,var(--dark) 100%);overflow:hidden}
#hero:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.03) 0 2px,transparent 2px 14px)}
#hero .wrap{position:relative;z-index:1;padding-bottom:12vh}#hero small{font:13px system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#E3C58E}#hero h1{font-weight:400;font-size:clamp(44px,8vw,112px);line-height:.98;margin:16px 0;letter-spacing:-.02em;max-width:13ch}#hero p{max-width:44ch;color:#D8CDBD;font-size:19px}
.btn{display:inline-block;margin-top:24px;padding:14px 34px;border:1px solid #E3C58E;color:#E3C58E;font:13px system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase}.btn:hover{background:#E3C58E;color:var(--dark)}
section.blk{padding:110px 0}.eyebrow{font:13px system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--gold)}h2{font-weight:400;font-size:clamp(32px,5vw,58px);line-height:1.08;margin:10px 0 18px}.lead{color:var(--mute);max-width:52ch}
.split{display:grid;gap:56px;grid-template-columns:1fr 1fr;align-items:center}.frame{aspect-ratio:4/5;background:linear-gradient(160deg,#C9A878,#7A5A32);position:relative;box-shadow:24px 24px 0 var(--ln)}.frame:after{content:"";position:absolute;inset:18px;border:1px solid rgba(255,255,255,.55)}
.work{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:40px}.piece{background:var(--paper);padding:14px;border:1px solid var(--ln)}.piece i{display:block;aspect-ratio:1;background:linear-gradient(135deg,#D8C4A2,#8C6B3F)}.piece:nth-child(2) i{background:linear-gradient(135deg,#B7B2A5,#4E4A40)}.piece:nth-child(3) i{background:linear-gradient(135deg,#E6D3B6,#B08A52)}.piece h3{font-weight:400;font-size:20px;margin:14px 0 2px}.piece p{margin:0;color:var(--mute);font-size:15px}
.dark{background:var(--dark);color:#EFE7DA;text-align:center}.dark h2{margin-inline:auto;max-width:20ch}.dark .lead{margin:0 auto;color:#B9AE9E}
footer{padding:36px 0;text-align:center;font:13px system-ui,sans-serif;letter-spacing:.15em;color:var(--mute);text-transform:uppercase}@media(max-width:760px){.split{grid-template-columns:1fr}nav{display:none}}
h1,h2,h3,h4{font-family:var(--h)}
${REVEAL_CSS}</style></head><body>
<header><div class="wrap"><a class="logo" href="#hero">Lumen</a><nav><a href="#story">Story</a><a href="#work">Work</a><a href="#visit">Visit</a></nav></div></header>
<section id="hero"><div class="wrap" data-rv><small>Atelier · Est. in craft</small><h1>Where light becomes an art form</h1><p>A studio devoted to timeless, handmade work and the quiet beauty of fine detail.</p><a class="btn" href="#work">Explore the collection</a></div></section>
<section class="blk" id="story"><div class="wrap split"><div data-rv><span class="eyebrow">Our story</span><h2>Made slowly, made well</h2><p class="lead">Every piece begins as a conversation. We take our time, choose honest materials and finish each detail by hand, so that what we make is meant to be kept for years.</p></div><div class="frame" data-rv></div></div></section>
<section class="blk" id="work" style="padding-top:0"><div class="wrap"><div data-rv><span class="eyebrow">Selected pieces</span><h2>The collection</h2></div><div class="work"><div class="piece" data-rv><i></i><h3>Golden hour</h3><p>Warm tones and soft edges.</p></div><div class="piece" data-rv><i></i><h3>Stone and smoke</h3><p>Quiet, grounded and calm.</p></div><div class="piece" data-rv><i></i><h3>First light</h3><p>Delicate, airy and bright.</p></div></div></div></section>
<section class="blk dark" id="visit"><div class="wrap" data-rv><span class="eyebrow">Visit the studio</span><h2>Come and see it in person</h2><p class="lead">We would be delighted to welcome you, show you the work and talk about your next project.</p><a class="btn" href="#hero">Get in touch</a></div></section>
<footer><div class="wrap">© Atelier Lumen</div></footer>
${REVEAL_JS}</body></html>`;

export const BUSINESS_HTML: Record<string, string> = {
  "biz-aurora": AURORA,
  "biz-orbit": ORBIT,
  "biz-tonal": TONAL,
  "biz-shadcn": SLATE,
  "biz-atelier": ATELIER,
};
