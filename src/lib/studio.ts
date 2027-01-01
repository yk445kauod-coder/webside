// The studio project: three real files that Webby reads and edits.
export const STUDIO_FILES = ["index.html", "styles.css", "script.js"] as const;
export type StudioFile = (typeof STUDIO_FILES)[number];
export type Files = Record<StudioFile, string>;

export const STARTER: Files = {
  "index.html": '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>موقعي</title>\n<link rel="stylesheet" href="styles.css">\n</head>\n<body>\n<h1>اكتب لـ Webby عايز تبني إيه</h1>\n<script src="script.js"></script>\n</body>\n</html>\n',
  "styles.css": "body { font-family: system-ui, sans-serif; margin: 0; padding: 2rem; text-align: center; }\n",
  "script.js": "",
};

const isFile = (v: string): v is StudioFile => (STUDIO_FILES as readonly string[]).includes(v);

export function studioPrompt(files: Files, request: string, selected?: string): string {
  const dump = STUDIO_FILES.map((f) => `<<<FILE ${f}>>>\n${files[f]}\n<<<END>>>`).join("\n");
  return `Current project:\n${dump}\n\n${selected ? `The owner selected this element:\n${selected}\n\n` : ""}Request: ${request}`;
}

/** Applies the model's FILE and EDIT blocks. Unfinished blocks are ignored, so a cut-off reply cannot break a file. */
export function applyReply(files: Files, reply: string): { files: Files; changed: StudioFile[]; errors: string[]; message: string } {
  const next = { ...files };
  const changed = new Set<StudioFile>();
  const errors: string[] = [];
  const block = /<<<(FILE|EDIT) ([\w.-]+)>>>\r?\n([\s\S]*?)\r?\n?<<<END>>>/g;
  for (const [, kind, name, body] of reply.matchAll(block)) {
    if (!isFile(name)) {
      errors.push(`unknown file ${name}`);
      continue;
    }
    if (kind === "FILE") {
      next[name] = body;
    } else {
      const m = /^<<<FIND>>>\r?\n([\s\S]*?)\r?\n<<<REPLACE>>>\r?\n?([\s\S]*)$/.exec(body);
      const parts = m ? next[name].split(m[1]) : [];
      if (!m || parts.length !== 2) {
        errors.push(`edit did not match exactly once in ${name}`);
        continue;
      }
      next[name] = parts[0] + m[2] + parts[1];
    }
    changed.add(name);
  }
  const message = reply.replace(block, "").replace(/<<<(FILE|EDIT)[\s\S]*$/, "").trim();
  return { files: next, changed: [...changed], errors, message };
}

// Reports the clicked element to the studio. Runs inside the sandboxed preview only.
const PICKER = `<script>addEventListener("click",function(e){e.preventDefault();e.stopPropagation();parent.postMessage({studioPick:e.target.outerHTML.slice(0,1500)},"*")},true)</script>`;

/** One self-contained page for the preview and the download. */
export function bundle(files: Files, pick = false): string {
  const css = `<style>\n${files["styles.css"].replace(/<\/style/gi, "<\\/style")}\n</style>`;
  const js = `<script>\n${files["script.js"].replace(/<\/script/gi, "<\\/script")}\n</script>`;
  let html = files["index.html"];
  const link = /<link[^>]+href=["']styles\.css["'][^>]*>/i;
  const script = /<script[^>]+src=["']script\.js["'][^>]*>\s*<\/script>/i;
  html = link.test(html) ? html.replace(link, () => css) : css + html;
  html = script.test(html) ? html.replace(script, () => js) : html + js;
  return pick ? PICKER + html : html;
}
