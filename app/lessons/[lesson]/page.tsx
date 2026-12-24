import Link from "next/link";
import { notFound } from "next/navigation";
import { Overview } from "@/components/Overview";
import { getLesson, getLessons, lessonsAfter } from "@/lib/course";
import { lessonOutline } from "@/lib/outline";
import { lessonName } from "@/lib/status";

type Props = { params: Promise<{ lesson: string }> };
/** Every page is built beforehand. Other addresses are "not found", and nothing is stored for them. */
export const dynamicParams = false;
export const generateStaticParams = () => getLessons().map((l) => ({ lesson: String(l.number) }));
export const generateMetadata = async ({ params }: Props) => ({ title: getLesson(Number((await params).lesson))?.title });

export default async function LessonPage({ params }: Props) {
  const { lesson: number } = await params;
  const lesson = getLesson(Number(number));
  if (!lesson) notFound();
  const hours = Math.round((lesson.parts.reduce((s, p) => s + p.minutes, 0) + lesson.evaluation.minutes) / 60);
  const projects = lesson.parts.find((p) => p.slug === "projects")?.steps.filter((s) => s.kind === "code").length;
  return (
    <>
      <p className="which">{lessonName(lesson.number)}</p>
      <h1>{lesson.title}</h1>
      <p className="lead">{lesson.outcome}</p>
      <ul className="facts"><li>About {hours} hours, in sessions of any length</li><li>{lesson.parts.length} parts</li>{projects && <li>{projects} projects</li>}</ul>
      {lesson.intro && <p>{lesson.intro}</p>}
      <p>Every answer, run and check is saved as you go. <Link href="/account">Create an account</Link> to carry on from another device.</p>
      <Overview base={`/lessons/${number}`} lesson={lessonOutline(lesson)} after={lessonsAfter(lesson.number)} />
      <h2>By the end you can</h2>
      <ul className="can">{lesson.skills.map((s) => <li key={s}>{s}</li>)}</ul>
    </>
  );
}
