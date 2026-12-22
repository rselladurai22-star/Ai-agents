import Link from "next/link";
import { getLesson, getStages } from "@/lib/course";

export default function Home() {
  const stages = getStages();
  let n = 0;
  return (
    <main id="main" className="home">
      <h1>Go from software developer to agentic AI engineer</h1>
      <p className="lead">Each lesson has you build something, break it, fix it, and then prove you can do it again without help.</p>
      <p><Link className="button primary" href="/lessons/1">Open Lesson 1</Link></p>
      <h2>The course</h2>
      <p>Lesson 1 is ready. The others are planned and will open one stage at a time.</p>
      <div className="stages">
        {stages.map((s, i) => (
          <section key={s.title}>
            <h3>Stage {i + 1}: {s.title}</h3>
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
