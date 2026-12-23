import Link from "next/link";
import { notFound } from "next/navigation";
import { Overview } from "@/components/Overview";
import { getLesson, getLessons, lessonAfter } from "@/lib/course";
import { lessonOutline } from "@/lib/outline";

type Props = { params: Promise<{ lesson: string }> };
export const generateStaticParams = () => getLessons().map((l) => ({ lesson: String(l.number) }));
export const generateMetadata = async ({ params }: Props) => ({ title: getLesson(Number((await params).lesson))?.title });

export default async function LessonPage({ params }: Props) {
  const { lesson: number } = await params;
  const lesson = getLesson(Number(number));
  if (!lesson) notFound();
  const hours = Math.round((lesson.parts.reduce((s, p) => s + p.minutes, 0) + lesson.evaluation.minutes) / 60);
  return (
    <>
      <h1>{lesson.title}</h1>
      {lesson.number === 0 && <p>The foundation lesson. You need some Python, averages and square roots. Any other maths is explained when you need it.</p>}
      <p className="lead">{lesson.outcome}</p>
      <p>About {hours} hours, in sessions of any length. Every answer, run and check is saved as you go. <Link href="/account">Create an account</Link> to carry on from another device.</p>
      <Overview base={`/lessons/${number}`} lesson={lessonOutline(lesson)} nextLesson={lessonAfter(lesson.number)} />
      <h2>By the end you can</h2>
      <ul>{lesson.skills.map((s) => <li key={s}>{s}</li>)}</ul>
    </>
  );
}
