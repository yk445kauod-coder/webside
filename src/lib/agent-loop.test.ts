import { describe, expect, it } from "vitest";
import { runAgentLoop } from "./agent-loop";
import { agentSystem } from "./template-agent";
import { listSlots } from "./template-site";
import type { TemplateProps } from "./template-site";

const props = { templateKey: "restaurant", texts: {}, images: {} } as unknown as TemplateProps;
const slots = listSlots("restaurant");
const base = { system: "s", history: [], props, slotCount: slots.texts.length, imageCount: slots.images.length };

describe("agent loop", () => {
  it("applies tool calls, feeds refusals back and lets the model fix them", async () => {
    const seen: string[] = [];
    let n = 0;
    const r = await runAgentLoop({
      ...base, request: "غيّر العنوان",
      step: async (_s, msgs) => {
        n++;
        const last = msgs[msgs.length - 1];
        if (last.role === "tool") seen.push(JSON.stringify(last.content));
        if (n === 1) return { text: "", toolCalls: [{ toolCallId: "a", toolName: "text", input: { i: 9999, v: "x" } }] };
        if (n === 2) return { text: "", toolCalls: [{ toolCallId: "b", toolName: "text", input: { i: 0, v: "مطعم النيل" } }] };
        return { text: "غيّرت العنوان.", toolCalls: [] };
      },
    });
    expect(seen[0]).toContain("refused");
    expect(seen[1]).toContain("done");
    expect(r.applied).toBe(1);
    expect(r.requested).toBe(2);
    expect(r.props.texts[0]).toBe("مطعم النيل");
    expect(r.text).toBe("غيّرت العنوان.");
  });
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
