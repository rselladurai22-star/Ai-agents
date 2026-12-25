import Link from "next/link";
import { notFound } from "next/navigation";
import { Evaluation } from "@/components/Evaluation";
import { LessonAdvice } from "@/components/AdviceList";
import { Arrow } from "@/components/icons";
import { PartView } from "@/components/PartView";
import { getLesson, getLessons, lessonsAfter } from "@/lib/course";
import { lessonOutline } from "@/lib/outline";
import { lessonName } from "@/lib/status";

type Props = { params: Promise<{ lesson: string; part: string }> };
/** Every page is built beforehand. Other addresses are "not found", and nothing is stored for them. */
export const dynamicParams = false;
export const generateStaticParams = () =>
  getLessons().flatMap((l) => [...l.parts.map((p) => p.slug), ...l.extra.map((x) => x.slug), "evaluation"].map((part) => ({ lesson: String(l.number), part })));
export async function generateMetadata({ params }: Props) {
  const { lesson, part } = await params;
  const found = getLesson(Number(lesson));
  const title = part === "evaluation" ? "Evaluation" : found?.parts.find((p) => p.slug === part)?.title ?? found?.extra.find((x) => x.slug === part)?.name;
  return { title: title && `${title}, ${lessonName(found!.number)}` };
}

export default async function PartPage({ params }: Props) {
  const { lesson: number, part: slug } = await params;
  const lesson = getLesson(Number(number));
  if (!lesson) notFound();
  const base = `/lessons/${number}`;
  const which = <p className="which">{lessonName(lesson.number)}: {lesson.title}</p>;
  if (slug === "evaluation") return <>{which}<h1>Lesson evaluation</h1><Evaluation key={lesson.number} lesson={lesson.number} outline={lessonOutline(lesson)} evaluation={lesson.evaluation} base={base} after={lessonsAfter(lesson.number)} lengths={Object.fromEntries(getLessons().map((l) => [l.number, l.evaluation.minutes]))} /></>;
  const extra = lesson.extra.find((x) => x.slug === slug);
  if (extra) return (
    <>
      {which}
      <h1>{extra.name}: extra practice</h1>
      <p className="lead">The same idea from another direction, then a chance to read and change working code. Take what you need: it isn’t required to finish the lesson.</p>
      <h2>Explained another way</h2>
      <PartView steps={extra.again} />
      <h2>Read it, then change it</h2>
      <PartView steps={extra.understand} />
      <p className="next actions"><Link className="button primary" href="/today">Back to Today</Link><Link className="button" href={`${base}/${extra.partSlug}`}>Go to the section</Link></p>
    </>
  );
  const i = lesson.parts.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const part = lesson.parts[i], next = lesson.parts[i + 1];
  return (
    <>
      <p className="which"><span>{lessonName(lesson.number)}: {lesson.title}</span>{part.label.startsWith("Section") && <span>{part.label}</span>}<span>{part.minutes} min</span></p>
      <h1>{part.title}</h1>
      <p className="lead">{part.summary}</p>
      <PartView steps={part.steps} />
      {part.skill && <LessonAdvice lesson={lessonOutline(lesson)} skill={part.skill} title="Before you move on" />}
      <p className="next"><Link className="button primary onward" href={next ? `${base}/${next.slug}` : `${base}/evaluation`}>Next: {next?.title ?? "Evaluation"}<Arrow /></Link></p>
    </>
  );
}
