export type Code = {
  id: string;
  /** Unique across the course: the lesson number and the id. */
  key: string; title: string; body: string; starter: string; solution: string; tests: string;
  support: { name: string; source: string }[]; hints: string[]; stuck?: string; optional?: boolean;
  /** The solution with its important pieces left blank. */
  guided?: string;
  /** Offer that version from the start, and not only after checks that don't pass. */
  fillFirst?: boolean;
  /** The project in small steps, each with the tests that finish it. */
  milestones?: Milestone[];
  /** The key of the project that this one can stand in for. */
  replaces?: string;
};
export type Choice = { body: string; options: string[]; answer: number; why?: string;
  /** In an evaluation: which skill the question tests, and what it is about. */
  skill?: string; topic?: string;
  /** See lib/order.ts. */
  salt?: string };
export type Explain = { body: string; model: string; rubric: string[] };
/** The lesson's folder and the name of something to try, such as "101/line". See components/demos/. */
export type Demo = `${string}/${string}`;
export type Dimension = "understanding" | "implementation" | "debugging" | "transfer";
export type Step = { phase?: string;
  /** The key of a task to finish first, because this question gives its answer away. */
  after?: string; title?: string; key: string; anchor: string; skills: string[]; dimension?: Dimension } & (
  | { kind: "read"; body: string;
      /** Optional detail, closed until it is opened. */
      deeper?: boolean }
  /** Something to try. It explains, and is never scored. */
  | { kind: "try"; body: string; demo: Demo }
  | ({ kind: "predict" | "quiz" } & Choice)
  | ({ kind: "explain" } & Explain)
  | ({ kind: "code" } & Code)
);
/** A question or coding task used only in spaced reviews. */
export type ReviewContent = { id: string } & (({ kind: "choice" } & Choice) | ({ kind: "code" } & Code));
export type SkillContent = { id: string; name: string; reminder: string; href: string; items: ReviewContent[] };
export type Part = { slug: string; skill?: string; title: string; label: string; minutes: number; summary: string; steps: Step[] };
/** Practice offered only to learners who need it. */
export type Extra = { skill: string; name: string; slug: string; partSlug: string; needs: string[]; again: Step[]; understand: Step[] };
export type Exam = { id: string; /** Where this version differs from the lesson's own list. */ practise?: Partial<Practise>; build: Code; debug: Code; cause: Choice; explain: Explain[]; quiz: Choice[] };
/** The skill to practise after a weak part of the evaluation, or a failed privacy test. */
export type Practise = Record<"build" | "debug" | "explain", string> & {
  /** Left out when a lesson has no private data to protect. */
  privacy?: string };
export type Lesson = {
  number: number; title: string; /** What a learner needs to know first. */ intro?: string; outcome: string; skills: string[]; parts: Part[];
  evaluation: { minutes: number; versions: Exam[]; practise: Practise };
  extra: Extra[];
};
export type TraceEntry = {
  request: { system: string; tools: { name: string }[]; messages: { role: string; content: unknown }[] };
  response: { content: unknown[]; stop_reason: string; usage: { input_tokens: number; output_tokens: number } };
};
export type RunResult = { stdout: string; error: string | null; trace: TraceEntry[] };
export type TestResult = { name: string; label: string; ok: boolean; message: string | null; stdout: string; trace: TraceEntry[] };

export type StepRecord = { done?: boolean; ok?: boolean; attempts?: number; helped?: boolean; picked?: number; ticks?: number[]; hints?: number;
  /** Tests that passed in the latest check of a project. */
  passed?: string[];
  /** Started from the partly written version. */
  guided?: boolean;
  /** The solution was shown. */
  solution?: boolean;
  /** Doing it again from the starter code, after finishing it with help. */
  retry?: boolean;
  /** What the learner said was in the way of a project. */
  stuck?: { why: StuckReason; day: string };
  /** The day of the last activity, and its place in the list of events. */
  day?: string; order?: number };
/** steps: show me smaller steps. swap: give me another project. time: later. */
export type StuckReason = "steps" | "swap" | "time";
export type Milestone = { title: string; body: string; tests: string[] };
export type EvalScore = { lesson: number; version: string; at: number; build: number; debug: number; explain: number; quiz: number; access: boolean; total: number; passed: boolean; failed: string[];
  /** Was the cause of the bug named correctly? */
  cause?: boolean;
  /** What the missed questions were about. */
  missed?: { skill: string; topic: string }[] };
