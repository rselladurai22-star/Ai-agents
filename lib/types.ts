export type Code = {
  id: string; title: string; body: string; starter: string; solution: string; tests: string;
  support: { name: string; source: string }[]; hints: string[]; stuck?: string; optional?: boolean; help: boolean;
};
export type Choice = { body: string; options: string[]; answer: number; why?: string };
export type Explain = { body: string; model: string; rubric: string[] };
export type Step = { phase?: string; title?: string; key: string } & (
  | { kind: "read"; body: string }
  | ({ kind: "predict" | "quiz" } & Choice)
  | ({ kind: "explain" } & Explain)
  | ({ kind: "code" } & Code)
);
export type Part = { slug: string; title: string; label: string; minutes: number; summary: string; steps: Step[] };
export type Exam = { id: string; build: Code; debug: Code; cause: Choice; explain: Explain[]; quiz: Choice[] };
export type Lesson = {
  number: number; title: string; outcome: string; skills: string[]; parts: Part[];
  evaluation: { minutes: number; versions: Exam[] };
};
export type TraceEntry = {
  request: { system: string; tools: { name: string }[]; messages: { role: string; content: unknown }[] };
  response: { content: unknown[]; stop_reason: string; usage: { input_tokens: number; output_tokens: number } };
};
export type RunResult = { stdout: string; error: string | null; trace: TraceEntry[] };
export type TestResult = { name: string; label: string; ok: boolean; message: string | null; stdout: string; trace: TraceEntry[] };
