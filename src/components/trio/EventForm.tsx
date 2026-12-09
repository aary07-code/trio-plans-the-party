import { ArrowLeft, FlaskConical, Sparkles, Users2 } from "lucide-react";
import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AGENT_MODEL_LABEL } from "@/lib/agents/ai/schemas";
import { EVENT_TYPES, type AgentMode, type EventInput } from "@/lib/agents/types";
import {
  EMPTY_EVENT_FORM,
  validateEventForm,
  type EventFormErrors,
  type EventFormValues,
} from "@/lib/event-form";
import { toLocalISODate } from "@/lib/format";
import { cn } from "@/lib/utils";

const control =
  "h-11 w-full rounded-lg border border-input bg-surface/70 px-3.5 text-sm text-foreground outline-hidden transition-[border-color,box-shadow] placeholder:text-muted-foreground/60 focus:border-violet/70 focus:ring-3 focus:ring-violet/20 aria-invalid:border-destructive/70";

interface FieldProps {
  label: string;
  error: string | undefined;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}

function Field({ label, error, optional = false, className, children }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-sm font-medium">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">Optional</span>}
      </label>
      {children({ id, "aria-invalid": Boolean(error), ...(error ? { "aria-describedby": errorId } : {}) })}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const MODES = [
  {
    id: "ai",
    label: "Live AI",
    text: `Three real ${AGENT_MODEL_LABEL} agents. Takes about a minute.`,
    Icon: Sparkles,
    on: "border-cyan/60 bg-cyan/10",
    icon: "text-cyan",
  },
  {
    id: "demo",
    label: "Demo",
    text: "Instant rule-based simulation. No AI is used.",
    Icon: FlaskConical,
    on: "border-amber/50 bg-amber/10",
    icon: "text-amber",
  },
] as const;

interface EventFormProps {
  mode: AgentMode;
  onModeChange: (mode: AgentMode) => void;
  onSubmit: (input: EventInput) => void;
  onBack: () => void;
}

export function EventForm({ mode, onModeChange, onSubmit, onBack }: EventFormProps) {
  const [values, setValues] = useState<EventFormValues>(EMPTY_EVENT_FORM);
  const [errors, setErrors] = useState<EventFormErrors>({});
  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toLocalISODate(d);
  }, []);

  const set = (field: keyof EventFormValues) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => {
      if (!e[field]) return e;
      const { [field]: _removed, ...rest } = e;
      return rest;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateEventForm(values, new Date());
    if (result.ok) {
      onSubmit(result.data);
    } else {
      setErrors(result.errors);
    }
  };

  const errorCount = Object.keys(errors).length;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back
      </button>
      <p className="mt-6 font-mono text-xs tracking-widest text-cyan uppercase">Step 1 of 3 · Brief</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Tell us about your event</h1>
      <p className="mt-3 text-muted-foreground">
        This brief is what Mastermind works from. Every field shapes the plan.
      </p>

      <form onSubmit={handleSubmit} noValidate className="glass animate-rise mt-8 rounded-2xl p-5 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Event type" error={errors.eventType}>
            {(p) => (
              <select
                {...p}
                value={values.eventType}
                onChange={(e) => set("eventType")(e.target.value)}
                className={cn(control, values.eventType === "" && "text-muted-foreground/70")}
              >
                <option value="" disabled>
                  Select a type
                </option>
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Event name" error={errors.eventName}>
            {(p) => (
              <input
                {...p}
                type="text"
                maxLength={80}
                placeholder="e.g. Synapse 2027"
                value={values.eventName}
                onChange={(e) => set("eventName")(e.target.value)}
                className={control}
              />
            )}
          </Field>
          <Field label="Event date" error={errors.date}>
            {(p) => (
              <input
                {...p}
                type="date"
                min={minDate}
                value={values.date}
                onChange={(e) => set("date")(e.target.value)}
                className={control}
              />
            )}
          </Field>
          <Field label="Event start time" error={errors.startTime}>
            {(p) => (
              <input
                {...p}
                type="time"
                value={values.startTime}
                onChange={(e) => set("startTime")(e.target.value)}
                className={control}
              />
            )}
          </Field>
          <Field label="Total budget (INR)" error={errors.budget}>
            {(p) => (
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-muted-foreground">
                  ₹
                </span>
                <input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="250000"
                  value={values.budget}
                  onChange={(e) => set("budget")(e.target.value)}
                  className={cn(control, "pl-8")}
                />
              </div>
            )}
          </Field>
          <Field label="Number of guests" error={errors.guests}>
            {(p) => (
              <input
                {...p}
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                placeholder="150"
                value={values.guests}
                onChange={(e) => set("guests")(e.target.value)}
                className={control}
              />
            )}
          </Field>
          <Field label="Event location" error={errors.location} className="sm:col-span-2">
            {(p) => (
              <input
                {...p}
                type="text"
                maxLength={120}
                placeholder="Venue, city"
                value={values.location}
                onChange={(e) => set("location")(e.target.value)}
                className={control}
              />
            )}
          </Field>
          <Field
            label="Additional requirements"
            error={errors.requirements}
            optional
            className="sm:col-span-2"
          >
            {(p) => (
              <textarea
                {...p}
                rows={4}
                maxLength={500}
                placeholder="Dietary needs, theme, accessibility, anything the agents should account for"
                value={values.requirements}
                onChange={(e) => set("requirements")(e.target.value)}
                className={cn(control, "h-auto resize-y py-3")}
              />
            )}
          </Field>
        </div>

        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-medium">How should the agents run?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {MODES.map((m) => (
              <label
                key={m.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-violet/30",
                  mode === m.id ? m.on : "border-input bg-surface/70 hover:border-foreground/25",
                )}
              >
                <input
                  type="radio"
                  name="agent-mode"
                  value={m.id}
                  checked={mode === m.id}
                  onChange={() => onModeChange(m.id)}
                  className="sr-only"
                />
                <m.Icon className={cn("mt-0.5 size-4 shrink-0", m.icon)} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{m.label}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{m.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className={cn("text-sm", errorCount > 0 ? "text-destructive" : "text-muted-foreground")}>
            {errorCount > 0
              ? `Fix ${errorCount} field${errorCount === 1 ? "" : "s"} to continue.`
              : "The agents start as soon as you submit."}
          </p>
          <button
            type="submit"
            className="btn-primary inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-base font-medium"
          >
            <Users2 className="size-4" aria-hidden="true" />
            Assemble Your Agents
          </button>
        </div>
      </form>
    </div>
  );
}
