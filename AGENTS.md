<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Agent logic lives in `src/lib/agents/`. Demo mode is the pure mock functions chained by `runOrchestration`; AI mode is `src/lib/agents/ai/` (`runAiOrchestration`). Both return the same `OrchestrationResult` and `steps`, and the UI only renders those. Why: screens stay identical across modes.
- AI mode makes one server function call per agent (`ai/agents.functions.ts`), sequenced in the browser by `runAiOrchestration` with injected callers. Why: the log shows which agent is really running, each request stays short, and the loop is unit-testable.
- Every model reply is parsed with its Zod schema in `ai/schemas.ts` before use; the model itself gets that schema with length/range keywords and `$schema` stripped (`ai/gateway.server.ts`). Why: Gemini rejects those keywords with HTTP 400.
- `approved` and "verified" wording come only from the Devil's Advocate's own audit output; code checks in `ai/facts.ts` may downgrade a status, never upgrade it. Why: user rule against claiming approval the audit did not give.
- The whole user journey (landing, form, workflow, results) is view state in `src/routes/index.tsx`; the current run (mode, live steps, plan) is local state, not persisted. Why: MVP scope set by the user.
- Colors come from tokens in `src/styles.css` (`violet` = Mastermind, `cyan` = Workhorse, `ember` = Devil's Advocate). Why: one accent per agent across every screen.
