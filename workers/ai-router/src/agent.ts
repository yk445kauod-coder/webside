import { generateText, jsonSchema, tool, type LanguageModel, type ModelMessage, type ToolSet } from "ai";
import { z } from "zod";
import { AGENT_TOOLS, type AgentStepResult } from "../../../src/lib/agent-tools";

/** Native tool definitions without `execute`: the browser owns the page, so it runs the calls and reports back. */
export function agentTools(): ToolSet {
  const out: ToolSet = {};
  for (const [name, t] of Object.entries(AGENT_TOOLS)) {
    out[name] = tool({ description: t.description, inputSchema: jsonSchema(z.toJSONSchema(t.schema) as Parameters<typeof jsonSchema>[0]) });
  }
  return out;
}

/** One model step: the model either answers in text or calls tools. Used in a loop by the browser. */
export async function agentStep(model: LanguageModel, system: string, messages: ModelMessage[], signal?: AbortSignal): Promise<AgentStepResult> {
  const r = await generateText({ model, system, messages, tools: agentTools(), toolChoice: "auto", temperature: 0.2, maxOutputTokens: 3000, abortSignal: signal, maxRetries: 0 });
  return { text: r.text ?? "", toolCalls: r.toolCalls.map((c) => ({ toolCallId: c.toolCallId, toolName: c.toolName, input: c.input })) };
}
