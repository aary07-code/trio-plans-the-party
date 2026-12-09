import { createServerFn } from "@tanstack/react-start";
import { callAgent, reply } from "./gateway.server";
import {
  DEVIL_SYSTEM,
  MASTERMIND_SYSTEM,
  WORKHORSE_SYSTEM,
  auditPrompt,
  mastermindPrompt,
  workhorsePrompt,
} from "./prompts.server";
import {
  auditRequestSchema,
  auditSchema,
  mastermindRequestSchema,
  mastermindSchema,
  workhorseRequestSchema,
  workhorseSchema,
} from "./schemas";

// One server function per agent, so each agent is its own model call and the
// browser can show which one is really running.

export const mastermindStep = createServerFn({ method: "POST" })
  .inputValidator((d) => mastermindRequestSchema.parse(d))
  .handler(({ data }) =>
    reply("Mastermind", () =>
      callAgent({
        name: "mastermind_brief",
        system: MASTERMIND_SYSTEM,
        user: mastermindPrompt(data.input),
        schema: mastermindSchema,
      }),
    ),
  );

export const workhorseStep = createServerFn({ method: "POST" })
  .inputValidator((d) => workhorseRequestSchema.parse(d))
  .handler(({ data }) =>
    reply("Workhorse", () =>
      callAgent({
        name: "workhorse_plan",
        system: WORKHORSE_SYSTEM,
        user: workhorsePrompt(data),
        schema: workhorseSchema,
      }),
    ),
  );

export const auditStep = createServerFn({ method: "POST" })
  .inputValidator((d) => auditRequestSchema.parse(d))
  .handler(({ data }) =>
    reply("Devil's Advocate", () =>
      callAgent({
        name: "devils_advocate_audit",
        system: DEVIL_SYSTEM,
        user: auditPrompt(data),
        schema: auditSchema,
      }),
    ),
  );
