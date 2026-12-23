import Link from "next/link";
import { getLesson, getStages } from "@/lib/course";

export default function Home() {
  const stages = getStages();
  let n = -1; // the foundation lesson is number 0
  return (
    <main id="main" className="home">
      <h1>Go from software developer to agentic AI engineer</h1>
      <p className="lead">Each lesson has you build something, break it, fix it, and then prove you can do it again without help.</p>
      <p className="actions"><Link className="button primary" href="/lessons/0">Start with the foundation lesson</Link><Link className="button" href="/lessons/1">Go straight to Lesson 1</Link></p>
      <p>New to AI? Start with the foundation: you build a tiny language model yourself. If you can already explain tokens, temperature and context windows, go straight to Lesson 1.</p>
      <h2>The course</h2>
      <p>The foundation lesson and Lesson 1 are ready. The others are planned and will open one stage at a time.</p>
      <div className="stages">
        {stages.map((s, i) => (
          <section key={s.title}>
            <h3>{i === 0 ? "Start here" : `Stage ${i}`}: {s.title}</h3>
            <ol start={n + 1}>
              {s.lessons.map((title) => {
                const number = ++n;
                return <li key={title}>{getLesson(number) ? <Link href={`/lessons/${number}`}>{title}</Link> : title}</li>;
              })}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
