import { describe, expect, it } from "vitest";
import { runAgentLoop } from "./agent-loop";
import { agentSystem } from "./template-agent";
import { listSlots } from "./template-site";
import type { TemplateProps } from "./template-site";

const props = { templateKey: "restaurant", texts: {}, images: {} } as unknown as TemplateProps;
const slots = listSlots("restaurant");
const base = { system: "s", history: [], props, slotCount: slots.texts.length, imageCount: slots.images.length };

describe("agent loop", () => {
  it("stops at the step budget", async () => {
    const r = await runAgentLoop({ ...base, request: "x", maxSteps: 2, step: async () => ({ text: "", toolCalls: [{ toolCallId: "z", toolName: "nope", input: {} }] }) });
    expect(r.steps).toBe(2);
    expect(r.applied).toBe(0);
  });
  it("builds a system prompt with the page map and no JSON protocol", () => {
    const s = agentSystem(slots.texts, props);
    expect(s).toContain("Text slots");
    expect(s).not.toContain("Reply ONLY with JSON");
  });
});
