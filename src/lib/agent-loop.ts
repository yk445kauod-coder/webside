import type { ModelMessage } from "ai";
import { isAgentTool, type AgentStepResult } from "./agent-tools";
import { applyTplOps, type TplOp } from "./template-agent";
import type { TemplateProps } from "./template-site";

export interface LoopInput {
  system: string;
  history: { role: "user" | "assistant"; content: string }[];
  request: string;
  props: TemplateProps;
  slotCount: number;
  imageCount: number;
  /** One model step; throws when the router is unreachable. */
  step: (system: string, messages: ModelMessage[]) => Promise<AgentStepResult>;
  maxSteps?: number;
}
export interface LoopResult { props: TemplateProps; applied: number; requested: number; text: string; steps: number }

/**
 * ReAct loop: the model calls tools, each call is applied to the page and its result (done / why it was refused) goes
 * back to the model, until it answers in text or the step budget ends.
 */
export async function runAgentLoop(o: LoopInput): Promise<LoopResult> {
  const messages: ModelMessage[] = [...o.history.slice(-8), { role: "user", content: o.request }];
  let props = o.props;
  let applied = 0;
  let requested = 0;
  let text = "";
  const max = o.maxSteps ?? 4;
  let steps = 0;
  for (; steps < max; steps++) {
    const r = await o.step(o.system, messages);
    if (r.text.trim()) text = r.text.trim();
    if (!r.toolCalls.length) { steps++; break; }
    messages.push({
      role: "assistant",
      content: [
        ...(r.text.trim() ? [{ type: "text" as const, text: r.text.trim() }] : []),
        ...r.toolCalls.map((c) => ({ type: "tool-call" as const, toolCallId: c.toolCallId, toolName: c.toolName, input: c.input })),
      ],
    });
    const results = r.toolCalls.map((c) => {
      requested++;
      let msg: string;
      if (!isAgentTool(c.toolName)) msg = `refused: unknown tool ${c.toolName}`;
      else {
        const op = { op: c.toolName, ...(c.input as object) } as TplOp;
        const res = applyTplOps(props, [op], o.slotCount, o.imageCount);
        if (res.applied) { props = res.props; applied += res.applied; msg = "done"; }
        else msg = `refused: ${res.rejected[0] ?? "nothing changed"}`;
      }
      return { type: "tool-result" as const, toolCallId: c.toolCallId, toolName: c.toolName, output: { type: "text" as const, value: msg } };
    });
    messages.push({ role: "tool", content: results });
  }
  return { props, applied, requested, text, steps };
}
