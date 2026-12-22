import { notFound } from "next/navigation";
import { LessonNav } from "@/components/LessonNav";
import { getLesson } from "@/lib/course";
import { outline } from "@/lib/outline";

export default async function LessonLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lesson: string }> }) {
  const { lesson: number } = await params;
  const lesson = getLesson(Number(number));
  if (!lesson) notFound();
  return (
    <div className="lesson">
      <LessonNav base={`/lessons/${number}`} parts={outline(lesson)} />
      <main id="main">{children}</main>
    </div>
  );
}
