// Dynamic-plan integrations. Only PUBLIC client configuration is stored here (URLs, publishable keys),
// because the published site is static HTML: anything placed in it is visible to every visitor.
// Secrets (service-role keys, DB connection strings, Neon AI Gateway tokens, GitHub tokens) are refused.

export type ProviderId = "supabase" | "firebase" | "neon" | "d1" | "ai";

export interface FieldDef {
  key: string;
  label: string;
  placeholder: string;
  optional?: boolean;
}
export interface ProviderDef {
  id: ProviderId;
  label: string;
  desc: string;
  fields: FieldDef[];
}

export const PROVIDERS: ProviderDef[] = [
  {
    id: "ai",
    label: "Neon AI Gateway (توكن سري على السيرفر)",
    desc: "الموقع بيكلّم الـ Gateway عن طريق بروكسي عندنا. التوكن بيتشفّر ومش بيظهر في الصفحة.",
    fields: [{ key: "model", label: "الموديل", placeholder: "اختياري", optional: true }],
  },
  {
    id: "d1",
    label: "Cloudflare D1 (مستضاف عندنا)",
    desc: "جداول بيانات جاهزة لموقعك بدون أي إعداد: حجوزات، نماذج، تعليقات. بتتخزن في قاعدة WebSide.",
    fields: [{ key: "collections", label: "أسماء المجموعات (مفصولة بفاصلة)", placeholder: "bookings, reviews" }, { key: "publicRead", label: "السماح بقراءة السجلات من الموقع (yes/no)", placeholder: "no", optional: true }],
  },
  {
    id: "supabase",
    label: "Supabase (PostgreSQL + Auth + Storage)",
    desc: "اربط مشروعك: قاعدة بيانات، تسجيل دخول، وتخزين ملفات. استخدم المفتاح العام (anon / publishable) فقط.",
    fields: [
      { key: "url", label: "Project URL", placeholder: "https://xxxx.supabase.co" },
      { key: "anonKey", label: "Publishable / anon key", placeholder: "sb_publishable_… أو eyJ…" },
    ],
  },
  {
    id: "firebase",
    label: "Firebase (RTDB + Auth + Storage)",
    desc: "Realtime Database وتسجيل الدخول وتخزين الملفات من مشروع Firebase بتاعك (Web config).",
    fields: [
      { key: "apiKey", label: "apiKey", placeholder: "AIza…" },
      { key: "databaseURL", label: "databaseURL", placeholder: "https://xxx-default-rtdb.firebaseio.com", optional: true },
      { key: "storageBucket", label: "storageBucket", placeholder: "xxx.appspot.com", optional: true },
      { key: "projectId", label: "projectId", placeholder: "my-project", optional: true },
    ],
  },
  {
    id: "neon",
    label: "Neon (Auth + Data API)",
    desc: "Neon Auth لتسجيل الدخول وData API (PostgREST) للقراءة والكتابة على قاعدة Neon مع صلاحيات RLS.",
    fields: [
      { key: "authUrl", label: "Auth URL", placeholder: "https://ep-xxx-auth.neonauth.us-east-1.aws.neon.tech/neondb/auth", optional: true },
      { key: "dataApiUrl", label: "Data API URL", placeholder: "https://ep-xxx.apirest.us-east-1.aws.neon.tech/neondb/rest/v1", optional: true },
    ],
  },
];

export const providerDef = (id: string) => PROVIDERS.find((p) => p.id === id);

const httpsUrl = (v: string) => /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w./-]*)?$/i.test(v);
const NAME = /^[a-z][a-z0-9_]{0,30}$/;

/** True when a JWT-looking key carries the service_role claim (a secret that must never be published). */
export function isServiceRoleKey(key: string): boolean {
  if (/service[_-]?role/i.test(key) || /^sb_secret_/i.test(key)) return true;
  const parts = key.split(".");
  if (parts.length !== 3) return false;
  try {
    const b = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(b + "=".repeat((4 - (b.length % 4)) % 4))) as { role?: string };
    return json.role === "service_role";
  } catch {
    return false;
  }
}

export type Cfg = Record<string, string>;

export function validateConfig(provider: string, input: Record<string, unknown>): { config: Cfg } | { error: string } {
  const def = providerDef(provider);
  if (!def) return { error: "تكامل غير معروف." };
  const get = (k: string) => (typeof input[k] === "string" ? (input[k] as string).trim() : "");
  const cfg: Cfg = {};
  for (const f of def.fields) {
    const v = get(f.key);
    if (!v && !f.optional) return { error: `الحقل مطلوب: ${f.label}` };
    if (v.length > 400) return { error: `القيمة طويلة جداً: ${f.label}` };
    if (v) cfg[f.key] = v;
  }
  if (provider === "supabase") {
    cfg.url = cfg.url.replace(/\/+$/, "");
    if (!httpsUrl(cfg.url)) return { error: "Project URL لازم يبدأ بـ https://" };
    if (isServiceRoleKey(cfg.anonKey)) return { error: "ده مفتاح سري (service role). استخدم المفتاح العام (anon / publishable) بس، المفتاح السري ممنوع في الموقع المنشور." };
    if (!/^[\w.-]{20,}$/.test(cfg.anonKey)) return { error: "شكل المفتاح غير صحيح." };
  }
  if (provider === "firebase") {
    if (!/^AIza[\w-]{30,}$/.test(cfg.apiKey)) return { error: "apiKey غير صحيح (لازم يبدأ بـ AIza)." };
    if (cfg.databaseURL) {
      cfg.databaseURL = cfg.databaseURL.replace(/\/+$/, "");
      if (!httpsUrl(cfg.databaseURL) || !/(firebaseio\.com|firebasedatabase\.app)$/.test(cfg.databaseURL)) return { error: "databaseURL غير صحيح." };
    }
    if (cfg.storageBucket && !/^[a-z0-9._-]+$/i.test(cfg.storageBucket)) return { error: "storageBucket غير صحيح." };
    if (cfg.projectId && !/^[a-z0-9-]+$/i.test(cfg.projectId)) return { error: "projectId غير صحيح." };
  }
  if (provider === "neon") {
    if (!cfg.authUrl && !cfg.dataApiUrl) return { error: "أدخل Auth URL أو Data API URL على الأقل." };
    for (const k of ["authUrl", "dataApiUrl"]) {
      if (!cfg[k]) continue;
      cfg[k] = cfg[k].replace(/\/+$/, "");
      if (!httpsUrl(cfg[k]) || !/\.neon\.tech\b/.test(cfg[k])) return { error: `${k} لازم يكون رابط https من neon.tech.` };
    }
  }
  if (provider === "ai") {
    cfg.model = (cfg.model ?? "").slice(0, 80);
  }
  if (provider === "d1") {
    const names = (cfg.collections ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!names.length || names.length > 10) return { error: "أدخل من 1 إلى 10 مجموعات." };
    if (names.some((n) => !NAME.test(n))) return { error: "أسماء المجموعات: حروف إنجليزية صغيرة وأرقام و _ وتبدأ بحرف." };
    cfg.collections = [...new Set(names)].join(",");
    cfg.publicRead = /^(yes|true|1|نعم)$/i.test(cfg.publicRead ?? "") ? "yes" : "no";
  }
  return { config: cfg };
}

export interface StoredIntegration {
  provider: ProviderId;
  config: Cfg;
  enabled: boolean;
}

const jsonForScript = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(new RegExp("\\u2028", "g"), "\\u2028").replace(new RegExp("\\u2029", "g"), "\\u2029");

/** Tiny REST helpers (no SDKs) exposed on window.WebSide for the page's own scripts. */
export function clientScript(items: StoredIntegration[], slug: string, origin: string): string {
  const on = items.filter((i) => i.enabled);
  if (!on.length) return "";
  const cfg: Record<string, Cfg> = {};
  for (const i of on) cfg[i.provider] = i.config;
  return `(function(){
var C=${jsonForScript(cfg)},W=window.WebSide=window.WebSide||{},O=${jsonForScript(origin)},SLUG=${jsonForScript(slug)};
function j(r){return r.text().then(function(t){var d;try{d=t?JSON.parse(t):null}catch(e){d=t}if(!r.ok)throw new Error((d&&(d.message||d.error&&d.error.message||d.error))||r.statusText);return d})}
function req(u,o){return fetch(u,o).then(j)}
function tok(k){try{return sessionStorage.getItem('ws_'+k)||''}catch(e){return ''}}
function put(k,v){try{sessionStorage.setItem('ws_'+k,v||'')}catch(e){}}
if(C.ai){W.ai={chat:function(prompt){return req(O+'/api/sites/'+SLUG+'/ai',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:prompt})}).then(function(d){return d.text})}}}
if(C.d1){var cols=C.d1.collections.split(',');W.d1={collections:cols,list:function(c){return req(O+'/api/sites/'+SLUG+'/data/'+c)},add:function(c,row){return req(O+'/api/sites/'+SLUG+'/data/'+c,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(row)})}}}
if(W.d1){document.addEventListener('submit',function(e){var f=e.target,c=f&&f.getAttribute&&f.getAttribute('data-ws-collection');if(!c)return;e.preventDefault();var row={};new FormData(f).forEach(function(v,k){if(typeof v==='string')row[k]=v});var m=f.querySelector('[data-ws-msg]'),b=f.querySelector('button');if(b)b.disabled=true;W.d1.add(c,row).then(function(){f.reset();if(m)m.textContent=f.getAttribute('data-ws-ok')||'OK'}).catch(function(x){if(m)m.textContent=String(x&&x.message||x)}).then(function(){if(b)b.disabled=false})});
document.querySelectorAll('[data-ws-list]').forEach(function(el){W.d1.list(el.getAttribute('data-ws-list')).then(function(d){var r=d&&d.records||[];if(!r.length){el.textContent=el.getAttribute('data-ws-empty')||'';return}r.forEach(function(x){var c=document.createElement('div');c.style.cssText='padding:14px 16px;border:1px solid rgba(128,128,128,.3);border-radius:14px';Object.keys(x).forEach(function(k){if(k==='id'||k==='created_at')return;var p=document.createElement('p');p.style.margin='2px 0';p.textContent=String(x[k]);c.appendChild(p)});el.appendChild(c)})}).catch(function(){})})}
if(C.supabase){var S=C.supabase;var sb=function(p,o){o=o||{};var h={apikey:S.anonKey,Authorization:'Bearer '+(tok('sb')||S.anonKey),'Content-Type':'application/json'};for(var k in (o.headers||{}))h[k]=o.headers[k];o.headers=h;return req(S.url+p,o)};
W.supabase={select:function(t,q){return sb('/rest/v1/'+t+'?select='+encodeURIComponent(q||'*'))},insert:function(t,row){return sb('/rest/v1/'+t,{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(row)})},
signUp:function(e,p){return sb('/auth/v1/signup',{method:'POST',body:JSON.stringify({email:e,password:p})})},
signIn:function(e,p){return sb('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:e,password:p})}).then(function(d){put('sb',d&&d.access_token);return d})},
signOut:function(){put('sb','')},
upload:function(b,path,file){return fetch(S.url+'/storage/v1/object/'+b+'/'+path,{method:'POST',headers:{apikey:S.anonKey,Authorization:'Bearer '+(tok('sb')||S.anonKey),'x-upsert':'true'},body:file}).then(j)},
publicUrl:function(b,path){return S.url+'/storage/v1/object/public/'+b+'/'+path}}}
if(C.firebase){var F=C.firebase;var q=function(p){return tok('fb')?(p.indexOf('?')<0?'?':'&')+'auth='+encodeURIComponent(tok('fb')):''};var idt='https://identitytoolkit.googleapis.com/v1/accounts:';
var fa=function(m,e,p){return req(idt+m+'?key='+F.apiKey,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,password:p,returnSecureToken:true})}).then(function(d){put('fb',d&&d.idToken);return d})};
W.firebase={auth:{signUp:function(e,p){return fa('signUp',e,p)},signIn:function(e,p){return fa('signInWithPassword',e,p)},signOut:function(){put('fb','')}},
rtdb:F.databaseURL?{get:function(p){return req(F.databaseURL+'/'+p+'.json'+q(''))},set:function(p,v){return req(F.databaseURL+'/'+p+'.json'+q(''),{method:'PUT',body:JSON.stringify(v)})},push:function(p,v){return req(F.databaseURL+'/'+p+'.json'+q(''),{method:'POST',body:JSON.stringify(v)})}}:undefined,
storage:F.storageBucket?{upload:function(path,file){return fetch('https://firebasestorage.googleapis.com/v0/b/'+F.storageBucket+'/o?name='+encodeURIComponent(path),{method:'POST',headers:tok('fb')?{Authorization:'Firebase '+tok('fb')}:{},body:file}).then(j)}}:undefined}}
if(C.neon){var N=C.neon;var nh=function(){var t=tok('neon');return t?{Authorization:'Bearer '+t,'Content-Type':'application/json'}:{'Content-Type':'application/json'}};
W.neon={auth:N.authUrl?{signUp:function(e,p,n){return req(N.authUrl+'/sign-up/email',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,password:p,name:n||e})})},
signIn:function(e,p){return fetch(N.authUrl+'/sign-in/email',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,password:p})}).then(function(r){return j(r)}).then(function(d){return fetch(N.authUrl+'/get-session',{credentials:'include'}).then(function(r){var t=r.headers.get('set-auth-jwt');if(t)put('neon',t);return d})})},
signOut:function(){put('neon','')}}:undefined,
data:N.dataApiUrl?{select:function(t,q){return req(N.dataApiUrl+'/'+t+(q?'?'+q:''),{headers:nh()})},insert:function(t,row){return req(N.dataApiUrl+'/'+t,{method:'POST',headers:Object.assign({Prefer:'return=representation'},nh()),body:JSON.stringify(row)})}}:undefined}}
})();`;
}

/** Adds the helper script to every page that is about to be published or exported. */
export function injectIntegrations<T extends { content: string }>(files: T[], script: string): T[] {
  if (!script) return files;
  const tag = `<script>${script}</script>`;
  return files.map((f) => (f.content.includes("</body>") ? { ...f, content: f.content.replace("</body>", () => tag + "</body>") } : f));
}

type Db = { all(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]> };

export async function loadIntegrations(db: Db, siteId: string): Promise<StoredIntegration[]> {
  const rows = await db.all("SELECT provider, config, enabled FROM site_integrations WHERE site_id = ?", [siteId]);
  const out: StoredIntegration[] = [];
  for (const r of rows) {
    if (!providerDef(String(r.provider))) continue;
    try {
      out.push({ provider: String(r.provider) as ProviderId, config: JSON.parse(String(r.config)) as Cfg, enabled: Number(r.enabled) === 1 });
    } catch {}
  }
  return out;
}

/** The script for one site, or "" when the site is not on the Dynamic plan or nothing is enabled. */
export async function integrationScriptFor(db: Db, siteId: string, slug: string, origin: string): Promise<string> {
  const site = (await db.all("SELECT plan FROM sites WHERE id = ?", [siteId]))[0];
  if (!site || site.plan !== "dynamic") return "";
  return clientScript(await loadIntegrations(db, siteId), slug, origin);
}
