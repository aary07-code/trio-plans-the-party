import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import type { AgentReply } from "./schemas";

/** Thrown when a model reply is not the JSON the agent contract requires. */
class InvalidAgentOutput extends Error {}

const UNSUPPORTED = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "pattern",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
]);

function withoutLimits(node: unknown, isPropertyMap = false): unknown {
  if (Array.isArray(node)) return node.map((n) => withoutLimits(n));
  if (node === null || typeof node !== "object") return node;
  return Object.fromEntries(
    Object.entries(node)
      .filter(([key]) => isPropertyMap || !UNSUPPORTED.has(key))
      .map(([key, value]) => [key, withoutLimits(value, !isPropertyMap && key === "properties")]),
  );
}

/**
 * The model rejects length and range keywords in a response schema, so it gets
 * the shape only; the full Zod schema still validates every reply.
 */
function providerSchema(schema: z.ZodType): Record<string, unknown> {
  return withoutLimits(z.toJSONSchema(schema)) as Record<string, unknown>;
}

/**
 * One real model call for one agent. The reply is streamed to its end, parsed
 * as JSON and validated against the agent's schema before anything is returned.
 */
export async function callAgent<T>(opts: {
  name: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
}): Promise<T> {
  const stream = await streamChatCompletion({
    model: "google/gemini-4-hydrogen",
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: opts.name, schema: providerSchema(opts.schema), strict: true },
    },
  });

  let text = "";
  for await (const event of stream) {
    if ("choices" in event) text += event.choices[0]?.delta.content ?? "";
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new InvalidAgentOutput(`${opts.name} did not return JSON (${text.length} chars)`);
  }
  const result = opts.schema.safeParse(parsed);
  if (!result.success) {
    throw new InvalidAgentOutput(`${opts.name} failed validation: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** Runs an agent and turns any failure into a message that is safe to show. */
export async function reply<T>(agent: string, run: () => Promise<T>): Promise<AgentReply<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error(`[agents] ${agent} gateway error`, error.code, error.httpStatus, error.ids);
      if (error.httpStatus === 402) {
        return { ok: false, error: `${agent} could not run: the AI credits for this app have run out.` };
      }
      if (error.httpStatus === 429) {
        return { ok: false, error: `${agent} could not run: the AI service is busy. Wait a moment and try again.` };
      }
      return { ok: false, error: `${agent} could not reach the AI model.` };
    }
    if (error instanceof InvalidAgentOutput) {
      console.error(`[agents] ${error.message}`);
      return { ok: false, error: `${agent} returned a response that did not pass validation, so it was not used.` };
    }
    console.error(`[agents] ${agent} failed`, error);
    return { ok: false, error: `${agent} stopped unexpectedly.` };
  }
}
