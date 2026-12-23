import Link from "next/link";
import { getLesson, getStages } from "@/lib/course";
import { lessonName } from "@/lib/status";

export default function Home() {
  // The foundation track and the tour come before Stage 1.
  const stages = getStages(), before = stages.findIndex((s) => s.lessons[0].number === 1);
  return (
    <main id="main" className="home">
      <h1>Go from software developer to agentic AI engineer</h1>
      <p className="lead">Each lesson has you build something, break it, fix it, and then prove you can do it again without help.</p>
      <p className="actions"><Link className="button primary" href="/lessons/101">Start with F1, Understanding AI</Link><Link className="button" href="/lessons/1">Go straight to Lesson 1</Link></p>
      <p>New to AI? Start with F1. You build a small example of each kind of AI and learn when to use which. If you can already explain tokens, temperature and context windows, go straight to Lesson 1.</p>
      <h2>The course</h2>
      <p>The lessons with a link are ready. The others are planned and will open one after the other.</p>
      <div className="stages">
        {stages.map((s, i) => (
          <section key={s.title}>
            <h3>{i < before ? s.title : `Stage ${i - before + 1}: ${s.title}`}</h3>
            {s.lessons[0].number === 0 && <p>A short tour of tokens, attention and context, until the foundation track covers them in depth.</p>}
            <ol className={s.lessons[0].number > 100 ? "track" : undefined} start={s.lessons[0].number % 100}>
              {s.lessons.map(({ number, title }) => <li key={number}>{getLesson(number) ? <Link href={`/lessons/${number}`} aria-label={`${lessonName(number)}: ${title}`}>{title}</Link> : title}</li>)}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
