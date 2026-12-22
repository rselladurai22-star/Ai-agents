import Link from "next/link";
import { notFound } from "next/navigation";
import { Overview } from "@/components/Overview";
import { getLesson } from "@/lib/course";
import { lessonOutline } from "@/lib/outline";

type Props = { params: Promise<{ lesson: string }> };
export const generateStaticParams = () => [{ lesson: "1" }];
export const generateMetadata = async ({ params }: Props) => ({ title: getLesson(Number((await params).lesson))?.title });

export default async function LessonPage({ params }: Props) {
  const { lesson: number } = await params;
  const lesson = getLesson(Number(number));
  if (!lesson) notFound();
  const hours = Math.round((lesson.parts.reduce((s, p) => s + p.minutes, 0) + lesson.evaluation.minutes) / 60);
  return (
    <>
      <h1>{lesson.title}</h1>
      <p className="lead">{lesson.outcome}</p>
      <p>About {hours} hours, in sessions of any length. Your code and answers are saved in this browser. <Link href="/account">Sign in</Link> to keep them on every device you use.</p>
      <Overview base={`/lessons/${number}`} lesson={lessonOutline(lesson)} />
      <h2>By the end you can</h2>
      <ul>{lesson.skills.map((s) => <li key={s}>{s}</li>)}</ul>
    </>
  );
}
