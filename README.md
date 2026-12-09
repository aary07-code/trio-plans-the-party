# Trio Plans The Party

Build: THE AGENT TRIO — AI EVENT PLANNER

Build a premium, modern, responsive AI Event Planner web application for a hackathon project called “The Agent Trio”.

The application uses three collaborating AI agents:

1. Mastermind — plans and delegates.
2. Workhorse — executes the plan.
3. Devil’s Advocate — audits, identifies risks and requests corrections.

1. DESIGN DIRECTION

Create a premium SaaS dashboard experience inspired by Linear, Vercel and modern AI products.

Design requirements:

* Dark navy/charcoal background.
* Subtle gradients and glowing accents.
* Electric violet and cyan as accent colors.
* Clean typography.
* Glass-like cards, subtle borders and soft shadows.
* Smooth transitions and micro-interactions.
* Professional, minimal and futuristic.
* Fully responsive on desktop and mobile.

Do not make it look like a generic AI chatbot.

2. LANDING PAGE

Create a landing page containing:

Brand: THE AGENT TRIO

Main headline:
“Plan Smarter. Execute Better. Leave Nothing to Chance.”

Subtitle:
“Three AI agents. One flawless event plan.”

Primary CTA:
“Plan My Event”

Add a section explaining the three agents using three visually distinct cards:

MASTERMIND:
Breaks events into actionable tasks and delegates responsibilities.

WORKHORSE:
Creates schedules, budget allocations and actionable checklists.

DEVIL’S ADVOCATE:
Audits the plan, identifies conflicts and sends issues back for correction.

Add a footer:
“Built for PromptWars × Syntax Squad Hackathon”

3. EVENT INPUT FORM

When the user clicks Plan My Event, display an event creation form.

Required fields:

* Event type: College Fest, Workshop, Birthday, Corporate Event, Wedding, Other.
* Event name.
* Event date.
* Event start time.
* Total budget in INR.
* Number of guests.
* Event location.
* Additional requirements (optional textarea).

Validation:

* All required fields must be completed.
* Budget must be greater than zero.
* Guest count must be greater than zero.
* Event date must be in the future.

CTA: “Assemble Your Agents”

4. AGENT EXECUTION DASHBOARD

After form submission, display an animated agent workflow.

Agent 1 — MASTERMIND:
Status: Planning
Tasks:

* Analyze event requirements.
* Break event into smaller tasks.
* Establish priorities.
* Assign responsibilities.

Agent 2 — WORKHORSE:
Status: Executing
Tasks:

* Generate event schedule.
* Allocate the budget.
* Generate preparation checklist.

Agent 3 — DEVIL’S ADVOCATE:
Status: Reviewing
Tasks:

* Check budget calculations.
* Detect schedule conflicts.
* Identify missing tasks.
* Identify potential risks.
* Request corrections when necessary.

Show:

* Individual agent status indicators.
* Agent activity log.
* Workflow progress indicator.
* Clear visual connections between agents.

5. RESULTS DASHBOARD

Display results in four separate tabs:

TAB 1: EVENT SCHEDULE

* Timeline of event activities.
* Start and end times.
* Activity descriptions.
* Assigned responsibilities.

TAB 2: BUDGET BREAKDOWN

* Total available budget.
* Category-wise allocations.
* Amount and percentage for each category.
* Visual budget chart.
* Remaining budget.
* Ensure total allocation never exceeds the budget.

TAB 3: TASK CHECKLIST

* Tasks grouped into preparation stages.
* Priority indicators.
* Completion checkboxes.
* Task descriptions.

TAB 4: RISK ANALYSIS

* Detected issues.
* Severity levels.
* Recommended corrections.
* Final verification status.

6. AGENT COLLABORATION LOGIC

For this initial version, implement a working local mock orchestration layer.

Create separate TypeScript functions:

* runMastermind()
* runWorkhorse()
* runDevilsAdvocate()

Use structured TypeScript objects for agent inputs and outputs.

The workflow must be:

User Input
→ Mastermind creates tasks
→ Workhorse creates schedule, budget and checklist
→ Devil’s Advocate audits all outputs
→ If issues exist, send corrections back to Workhorse
→ Re-audit the corrected plan
→ Display final verified results

Allow a maximum of two correction attempts.

The mock mode must be clearly identified as a demonstration until real AI integration is completed.

Do not pretend that mock responses are real AI outputs.

7. TECHNICAL REQUIREMENTS

* Use React, TypeScript and Tailwind CSS.
* Use reusable components.
* Use Lucide icons.
* Use clean, maintainable code.
* Use proper TypeScript types.
* Implement functional form validation.
* Implement functional tabs and checklist interactions.
* Implement working budget calculations.
* Implement a working agent workflow using mock data.
* Store the current generated plan in local state.
* Provide a reset/new event option.
* Ensure responsive mobile layout.

Do not expose any API keys.
Do not add unnecessary authentication.
Do not add paid dependencies.
Do not create non-functional buttons.

8. IMPORTANT

Build the actual functional application, not just a static design or screenshot.

Prioritize a working MVP over unnecessary features.

Start by creating the complete landing page, event form, agent execution dashboard and results dashboard.

After implementation, check for TypeScript errors and fix them.

Make sure the complete user journey works from event input to final plan generation.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://trio-plans-the-party.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5c975876-eedc-487d-a1e3-d6b1b64ace5d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
