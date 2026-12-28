import { z } from "zod";

/**
 * The site editor's operations as native tool schemas (Vercel AI SDK tool calling).
 * The tool name is the op name, so a tool call maps 1:1 onto a TplOp.
 */
const n = z.number().int();
export const AGENT_TOOLS = {
  text: { description: "Replace one text slot with new text. Use many calls to rewrite a whole section.", schema: z.object({ i: n.describe("text slot number"), v: z.string().describe("new text") }) },
  theme: { description: "Change the site's colours. Only the listed CSS variables exist; keep text readable against the background.", schema: z.object({ vars: z.record(z.string(), z.string()) }) },
  section: { description: "Hide, show or move a page section.", schema: z.object({ i: n, action: z.enum(["hide", "show", "up", "down"]) }) },
  move: { description: "Move one text or image from its original place by x/y pixels (max ±600). Key is t<text slot> or i<image slot>.", schema: z.object({ key: z.string(), x: z.number(), y: z.number() }) },
  move_reset: { description: "Put every moved element back.", schema: z.object({}) },
  page_add: { description: "Add a free page (About, Contact, FAQ, Offers…). Max 12 pages. Body lines: '# Heading', '## Sub', '- item', '---', '![alt](url)', '[Label](link)', '? Question | Answer'; other lines are paragraphs.", schema: z.object({ title: z.string(), body: z.string().optional(), path: z.string().optional() }) },
  page_set: { description: "Edit an existing page (send the whole new body).", schema: z.object({ path: z.string(), title: z.string().optional(), body: z.string().optional() }) },
  page_remove: { description: "Delete an existing page.", schema: z.object({ path: z.string() }) },
  font: { description: "Change fonts (heading and/or body) from the allowed list.", schema: z.object({ heading: z.string().optional(), body: z.string().optional() }) },
  css: { description: "Extra CSS for anything else (radius, shadows, spacing, gradients, animations). Replaces the previous custom CSS, so repeat rules to keep. No @import, no scripts.", schema: z.object({ css: z.string() }) },
  image: { description: "Replace an image slot with an https image URL or icon:<id>.", schema: z.object({ i: n, url: z.string() }) },
  link: { description: "Change where a template link/button goes (tel:, mailto:, https://wa.me/…, https://…). `from` must be exactly as listed under Links.", schema: z.object({ from: z.string(), to: z.string() }) },
  block_add: { description: "Add a new content block before the footer (offers, FAQ, gallery, contact form, pricing list…), same body format as pages, plus '@form Name, Phone, Message | Send'.", schema: z.object({ body: z.string() }) },
  block_set: { description: "Rewrite an added block.", schema: z.object({ n, body: z.string() }) },
  block_remove: { description: "Delete an added block.", schema: z.object({ n }) },
  menu_add: { description: "Add one menu item (max 40 per reply).", schema: z.object({ category: z.string().optional(), name: z.string(), price: z.string().optional(), desc: z.string().optional() }) },
  menu_remove: { description: "Remove a menu item by exact name.", schema: z.object({ name: z.string() }) },
} as const;

export type AgentToolName = keyof typeof AGENT_TOOLS;
export const isAgentTool = (s: string): s is AgentToolName => Object.prototype.hasOwnProperty.call(AGENT_TOOLS, s);

/** Wire format between the browser and the router for one agent step. */
export interface AgentCall { toolCallId: string; toolName: string; input: unknown }
export interface AgentStepResult { text: string; toolCalls: AgentCall[] }
