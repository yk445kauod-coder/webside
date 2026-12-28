import { describe, expect, it } from "vitest";
import { MockLanguageModelV3 } from "ai/test";
import { agentStep, agentTools } from "./agent";

describe("agent step", () => {
  it("exposes every editor op as a tool with a JSON schema", () => {
    const t = agentTools();
    expect(Object.keys(t)).toContain("text");
    expect(Object.keys(t)).toContain("theme");
    expect(Object.keys(t).length).toBeGreaterThanOrEqual(15);
  });
  it("returns the model's tool calls", async () => {
    const model = new MockLanguageModelV3({
      doGenerate: async () => ({
        content: [{ type: "tool-call", toolCallId: "c1", toolName: "text", input: JSON.stringify({ i: 3, v: "أهلاً" }) }],
        finishReason: { unified: "tool-calls", raw: "tool_calls" },
        usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } },
        warnings: [],
      }),
    });
    const r = await agentStep(model, "sys", [{ role: "user", content: "غيّر العنوان" }]);
    expect(r.toolCalls).toEqual([{ toolCallId: "c1", toolName: "text", input: { i: 3, v: "أهلاً" } }]);
  });
});
