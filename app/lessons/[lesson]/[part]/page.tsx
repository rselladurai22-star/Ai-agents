import Link from "next/link";
import { notFound } from "next/navigation";
import { Evaluation } from "@/components/Evaluation";
import { PartView } from "@/components/PartView";
import { getLesson } from "@/lib/course";

type Props = { params: Promise<{ lesson: string; part: string }> };
export const generateStaticParams = () => {
  const lesson = getLesson(1)!;
  return [...lesson.parts.map((p) => p.slug), "evaluation"].map((part) => ({ lesson: "1", part }));
};
export async function generateMetadata({ params }: Props) {
  const { lesson, part } = await params;
  return { title: part === "evaluation" ? "Evaluation" : getLesson(Number(lesson))?.parts.find((p) => p.slug === part)?.title };
}

export default async function PartPage({ params }: Props) {
  const { lesson: number, part: slug } = await params;
  const lesson = getLesson(Number(number));
  if (!lesson) notFound();
  const base = `/lessons/${number}`;
  if (slug === "evaluation") return <><h1>Lesson evaluation</h1><Evaluation lesson={lesson.number} evaluation={lesson.evaluation} base={base} /></>;
  const i = lesson.parts.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const part = lesson.parts[i], next = lesson.parts[i + 1];
  return (
    <>
      <h1>{part.title}</h1>
      <p className="lead">{part.summary}</p>
      <PartView part={part} />
      <p className="next"><Link className="button primary" href={next ? `${base}/${next.slug}` : `${base}/evaluation`}>Next: {next?.title ?? "Evaluation"}</Link></p>
    </>
  );
}
