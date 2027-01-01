import type { PageItem } from "./sanitize";

export interface TemplateInfo {
  key: string;
  name: string;
  nameAr: string;
  blurb: string;
  category: "food" | "beauty" | "health" | "retail" | "creative";
  thumb: string;
  pages: Array<{ key: string; title: string; path: string; items: PageItem[] }>;
}

export const STATIC_TEMPLATES: TemplateInfo[] = [];

export function getStaticTemplate(key: string): TemplateInfo | undefined {
  return STATIC_TEMPLATES.find((t) => t.key === key);
}
