import type {
  AgendaItem,
  BudgetCategoryBrief,
  EventInput,
  EventType,
  MastermindOutput,
  PlannedTask,
  Priority,
  Stage,
  Team,
} from "./types";

export const TEAM = {
  core: "Core Organising Team",
  venue: "Venue & Logistics",
  hospitality: "Hospitality & Catering",
  stage: "Stage & AV",
  outreach: "Outreach & Registrations",
  finance: "Finance",
} as const;

const TEAMS: Team[] = [
  { name: TEAM.core, responsibility: "Owns decisions, the run-of-show and the programme." },
  { name: TEAM.venue, responsibility: "Venue booking, layout, setup and clearance." },
  { name: TEAM.hospitality, responsibility: "Food, refreshments and guest comfort." },
  { name: TEAM.stage, responsibility: "Sound, lighting, screens and on-stage flow." },
  { name: TEAM.outreach, responsibility: "Invitations, registrations and headcount." },
  { name: TEAM.finance, responsibility: "Budget approval, tracking and vendor payments." },
];

type AgendaSeed = [title: string, description: string, durationMin: number, owner: string];
type CategorySeed = [name: string, weight: number, perGuest?: boolean];

interface Template {
  categories: CategorySeed[];
  agenda: AgendaSeed[];
  special: { title: string; description: string; owner: string };
}

const TEMPLATES: Record<EventType, Template> = {
  "College Fest": {
    categories: [
      ["Venue & Infrastructure", 0.2],
      ["Stage, Sound & Lighting", 0.22],
      ["Artists & Performers", 0.2],
      ["Food & Refreshments", 0.15, true],
      ["Marketing & Publicity", 0.1],
      ["Prizes & Certificates", 0.08],
      ["Security & Permits", 0.05],
    ],
    agenda: [
      ["Registration & entry", "Check IDs, hand out wristbands and schedules.", 40, TEAM.outreach],
      ["Inaugural ceremony", "Welcome address and lamp lighting.", 25, TEAM.core],
      ["Competitions & workshops", "Parallel contests across departments.", 100, TEAM.core],
      ["Food stalls & break", "Stalls open, stage reset for the evening.", 50, TEAM.hospitality],
      ["Cultural performances", "Dance, music and drama line-up.", 95, TEAM.stage],
      ["Headline act & prizes", "Main performance followed by prize distribution.", 70, TEAM.stage],
      ["Wind-down & clearance", "Crowd exit, stalls close, venue handover.", 40, TEAM.venue],
    ],
    special: {
      title: "Finalise performers and competition judges",
      description: "Confirm line-up, technical riders and judging criteria.",
      owner: TEAM.core,
    },
  },
  Workshop: {
    categories: [
      ["Venue", 0.22],
      ["Speakers & Trainers", 0.25],
      ["Food & Refreshments", 0.2, true],
      ["Materials & Kits", 0.15],
      ["AV & Equipment", 0.1],
      ["Marketing", 0.08],
    ],
    agenda: [
      ["Check-in & welcome coffee", "Badge pick-up and seating.", 25, TEAM.outreach],
      ["Introduction & goals", "Agenda, outcomes and housekeeping.", 20, TEAM.core],
      ["Session 1: concepts", "Trainer-led walkthrough of the core ideas.", 70, TEAM.core],
      ["Tea break", "Refreshments and informal questions.", 20, TEAM.hospitality],
      ["Session 2: hands-on", "Guided exercise in small groups.", 85, TEAM.core],
      ["Q&A and wrap-up", "Open questions, feedback forms, next steps.", 25, TEAM.core],
      ["Networking & pack-up", "Informal networking while the room is cleared.", 35, TEAM.venue],
    ],
    special: {
      title: "Prepare workshop materials and kits",
      description: "Slides, handouts and one kit per participant, plus spares.",
      owner: TEAM.core,
    },
  },
  Birthday: {
    categories: [
      ["Venue", 0.2],
      ["Food & Cake", 0.4, true],
      ["Decor", 0.15],
      ["Entertainment", 0.12],
      ["Return Gifts", 0.08],
      ["Photography", 0.05],
    ],
    agenda: [
      ["Guest arrival & welcome drinks", "Greet guests and settle everyone in.", 40, TEAM.hospitality],
      ["Games & activities", "Ice-breakers and party games.", 55, TEAM.core],
      ["Cake cutting", "Cake, candles and a toast.", 20, TEAM.core],
      ["Meal service", "Buffet or plated meal.", 65, TEAM.hospitality],
      ["Music & dancing", "Playlist or DJ set.", 50, TEAM.stage],
      ["Return gifts & farewell", "Hand out gifts and thank guests.", 25, TEAM.core],
    ],
    special: {
      title: "Order cake and return gifts",
      description: "Confirm flavour, size for the headcount and gift quantities.",
      owner: TEAM.hospitality,
    },
  },
  "Corporate Event": {
    categories: [
      ["Venue", 0.25],
      ["Catering", 0.3, true],
      ["AV & Production", 0.15],
      ["Speakers & Entertainment", 0.12],
      ["Branding & Collateral", 0.1],
      ["Logistics & Transport", 0.08],
    ],
    agenda: [
      ["Registration & networking", "Badges, coffee and introductions.", 40, TEAM.outreach],
      ["Welcome address", "Leadership opening remarks.", 20, TEAM.core],
      ["Keynote", "Main talk with slides.", 50, TEAM.stage],
      ["Panel & breakouts", "Moderated discussion and team sessions.", 70, TEAM.core],
      ["Meal & networking", "Catered meal.", 55, TEAM.hospitality],
      ["Awards & recognition", "Announcements and photo moments.", 40, TEAM.stage],
      ["Closing & networking", "Thank-you note and informal wrap-up.", 35, TEAM.core],
    ],
    special: {
      title: "Confirm speakers and collect presentations",
      description: "Lock the agenda, gather slides and test them on venue equipment.",
      owner: TEAM.core,
    },
  },
  Wedding: {
    categories: [
      ["Venue", 0.25],
      ["Catering", 0.32, true],
      ["Decor & Florals", 0.15],
      ["Photography & Video", 0.1],
      ["Entertainment", 0.08],
      ["Attire & Styling", 0.05],
      ["Logistics & Guest Stay", 0.05],
    ],
    agenda: [
      ["Guest arrival & welcome", "Ushers seat guests, welcome drinks served.", 45, TEAM.hospitality],
      ["Ceremony", "Main rituals and vows.", 80, TEAM.core],
      ["Photos & greetings", "Family portraits and guest greetings.", 50, TEAM.core],
      ["Meal service", "Dinner or lunch for all guests.", 85, TEAM.hospitality],
      ["Speeches & performances", "Toasts and family performances.", 45, TEAM.stage],
      ["Dancing & celebration", "Music and open dance floor.", 70, TEAM.stage],
      ["Farewell", "Send-off and guest departures.", 25, TEAM.core],
    ],
    special: {
      title: "Book photographer, decorator and officiant",
      description: "Share the shot list, theme and ritual requirements with each.",
      owner: TEAM.core,
    },
  },
  Other: {
    categories: [
      ["Venue", 0.25],
      ["Food & Refreshments", 0.3, true],
      ["Equipment & AV", 0.15],
      ["Decor", 0.1],
      ["Marketing & Invites", 0.1],
      ["Logistics", 0.1],
    ],
    agenda: [
      ["Guest arrival", "Welcome and seating.", 30, TEAM.outreach],
      ["Opening", "Introduction and purpose of the event.", 20, TEAM.core],
      ["Main programme", "Core activity of the event.", 100, TEAM.core],
      ["Refreshments", "Food and informal conversation.", 40, TEAM.hospitality],
      ["Second segment", "Follow-up activity or entertainment.", 60, TEAM.stage],
      ["Closing", "Thank-you note and departures.", 25, TEAM.core],
    ],
    special: {
      title: "Define the programme in detail",
      description: "Agree what happens in each segment and who leads it.",
      owner: TEAM.core,
    },
  },
};

/**
 * Agent 1 — MASTERMIND (mock).
 * Analyses the event, breaks it into tasks, sets priorities and assigns owners.
 * Rule-based demo logic: no AI model is called.
 */
export function runMastermind(input: EventInput): MastermindOutput {
  const template = TEMPLATES[input.eventType];
  const guests = input.guests.toLocaleString("en-IN");

  const seeds: [string, string, string, Stage, Priority, string][] = [
    ["goals", "Define goals and guest list", `Agree the purpose of ${input.eventName} and who is invited.`, "foundation", "high", TEAM.core],
    ["venue", `Book the venue at ${input.location}`, `Confirm capacity for ${guests} guests, access times and house rules.`, "foundation", "high", TEAM.venue],
    ["budget", "Lock the budget and get approval", "Share the category split and agree who signs off spends.", "foundation", "high", TEAM.finance],
    ["catering", `Confirm caterer for ${guests} guests`, "Collect quotes, finalise the menu and dietary options.", "logistics", "high", TEAM.hospitality],
    ["vendors", "Book stage, sound and decor vendors", "Compare quotes, sign agreements and pay advances.", "logistics", "medium", TEAM.stage],
    ["invites", "Send invitations and open registrations", "Share date, time, location and an RSVP deadline.", "logistics", "medium", TEAM.outreach],
    ["layout", "Plan layout and seating", "Entry, seating, stage, food counters and exits.", "logistics", "medium", TEAM.venue],
    ["special", template.special.title, template.special.description, "logistics", "high", template.special.owner],
    ["headcount", "Confirm final headcount", "Close RSVPs and pass numbers to the caterer and venue.", "final-week", "high", TEAM.outreach],
    ["briefing", "Brief the team on the run-of-show", "Walk through timings, roles and who to call for what.", "final-week", "medium", TEAM.core],
    ["signage", "Print signage, badges and schedules", "Directions, agenda boards and name tags.", "final-week", "low", TEAM.outreach],
    ["setup", "Set up the venue and run a tech check", "Arrive early, test sound, lights and screens.", "event-day", "high", TEAM.venue],
    ["desk", "Run the welcome desk", "Greet guests, tick off arrivals and answer questions.", "event-day", "medium", TEAM.outreach],
    ["closeout", "Settle payments and collect feedback", "Clear vendor balances and record lessons learned.", "event-day", "low", TEAM.finance],
  ];

  const requirements = input.requirements.trim();
  if (requirements) {
    seeds.splice(8, 0, [
      "requirements",
      "Address the additional requirements",
      `From the organiser: "${requirements}"`,
      "logistics",
      "high",
      TEAM.core,
    ]);
  }

  const tasks: PlannedTask[] = seeds.map(([tag, title, description, stage, priority, owner], i) => ({
    id: `m-${i + 1}`,
    tag,
    title,
    description,
    stage,
    priority,
    owner,
    addedBy: "mastermind",
  }));

  const agenda: AgendaItem[] = template.agenda.map(([title, description, durationMin, owner], i) => ({
    id: `a-${i + 1}`,
    title,
    description,
    durationMin,
    owner,
  }));

  const budgetCategories: BudgetCategoryBrief[] = template.categories.map(
    ([name, weight, perGuest]) => ({ name, weight, perGuest: perGuest === true }),
  );

  return {
    summary: `${input.eventType} "${input.eventName}" for ${guests} guests at ${input.location}.`,
    priorities: tasks.filter((t) => t.priority === "high").map((t) => t.title),
    teams: TEAMS,
    tasks,
    agenda,
    budgetCategories,
  };
}
