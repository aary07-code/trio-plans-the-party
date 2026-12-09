import { z } from "zod";
import { EVENT_TYPES, type EventInput } from "./agents/types";
import { toLocalISODate } from "./format";

export interface EventFormValues {
  eventType: string;
  eventName: string;
  date: string;
  startTime: string;
  budget: string;
  guests: string;
  location: string;
  requirements: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

export const EMPTY_EVENT_FORM: EventFormValues = {
  eventType: "",
  eventName: "",
  date: "",
  startTime: "",
  budget: "",
  guests: "",
  location: "",
  requirements: "",
};

const MAX_BUDGET = 1_000_000_000;
const MAX_GUESTS = 100_000;

function schema(now: Date) {
  const today = toLocalISODate(now);
  return z.object({
    eventType: z.enum(EVENT_TYPES, { message: "Choose an event type" }),
    eventName: z.string().trim().min(1, "Enter the event name").max(80, "Keep the name under 80 characters"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the event date")
      .refine((d) => d > today, "Event date must be in the future"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time"),
    budget: z
      .string()
      .trim()
      .min(1, "Enter the total budget")
      .refine((v) => Number.isFinite(Number(v)), "Enter the budget as a number")
      .refine((v) => Number(v) > 0, "Budget must be greater than zero")
      .refine((v) => Number(v) <= MAX_BUDGET, "Budget is too large"),
    guests: z
      .string()
      .trim()
      .min(1, "Enter the number of guests")
      .regex(/^-?\d+$/, "Enter a whole number of guests")
      .refine((v) => Number(v) > 0, "Guest count must be greater than zero")
      .refine((v) => Number(v) <= MAX_GUESTS, "Guest count is too large"),
    location: z.string().trim().min(1, "Enter the event location").max(120, "Keep the location under 120 characters"),
    requirements: z.string().trim().max(500, "Keep this under 500 characters"),
  });
}

export type EventFormResult =
  | { ok: true; data: EventInput }
  | { ok: false; errors: EventFormErrors };

export function validateEventForm(values: EventFormValues, now: Date): EventFormResult {
  const parsed = schema(now).safeParse(values);
  if (!parsed.success) {
    const errors: EventFormErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof EventFormValues | undefined;
      if (field && !errors[field]) errors[field] = issue.message;
    }
    return { ok: false, errors };
  }
  const v = parsed.data;
  return {
    ok: true,
    data: {
      eventType: v.eventType,
      eventName: v.eventName,
      date: v.date,
      startTime: v.startTime,
      budget: Math.floor(Number(v.budget)),
      guests: Number(v.guests),
      location: v.location,
      requirements: v.requirements,
    },
  };
}
