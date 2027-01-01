import type { PageDraft, SiteSnapshot } from "./types/blocks";

// ============================================================
// Starter templates for new sites. Zero-budget: everything is
// plain typed blocks, no external assets.
// ============================================================

export interface Template {
  key: string;
  name: string;
  blurb: string;
  accent: "copper" | "orange";
  snapshot: SiteSnapshot;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

const blank: Template = {
  key: "blank",
  name: "Blank canvas",
  blurb: "Start empty and build from scratch.",
  accent: "copper",
  snapshot: {
    home: {
      title: "Home",
      path: "/",
      blocks: [
        {
          id: uid(),
          kind: "hero",
          style: "tint",
          title: "Your web. Your side.",
          subtitle:
            "A clean starting point. Use the block editor to add headings, text, images and buttons.",
          align: "center",
        },
        {
          id: uid(),
          kind: "paragraph",
          style: "light",
          text: "This is a blank canvas. Pick a block on the left to begin shaping your site.",
        },
      ],
    },
  },
};

export const TEMPLATES: Template[] = [blank];

export function getTemplate(key: string): Template {
  return TEMPLATES.find((t) => t.key === key) ?? blank;
}

/** Fresh page drafts for a new site (every block gets a unique id). */
export function blankPages(template: Template): PageDraft[] {
  return Object.entries(template.snapshot).map(([key, page]) => ({
    key,
    title: page.title,
    path: page.path,
    blocks: page.blocks.map((b) => ({ ...b, id: uid() })),
  }));
}