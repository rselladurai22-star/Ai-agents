import { DemoView } from "@/components/Demos";
import { RouteMap, STAGE_COLOURS } from "@/components/RouteMap";
import Link from "next/link";
import { getLesson, getStages } from "@/lib/course";
import { lessonName } from "@/lib/status";

export default function Home() {
  // The foundation track and the tour come before Stage 1.
  const stages = getStages(), before = stages.findIndex((s) => s.lessons[0].number === 1);
  return (
    <main id="main" className="home">
      <div className="hero">
        <div>
          <h1>Go from software developer to agentic AI engineer</h1>
          <p className="lead">Each lesson has you build something, break it, fix it, and then prove you can do it again without help.</p>
          <p className="actions"><Link className="button primary" href="/lessons/101">Start with F1, Understanding AI</Link><Link className="button" href="/lessons/1">Go straight to Lesson 1</Link></p>
          <p className="note">New to AI? Start with F1. If you can already explain tokens, temperature and context windows, go straight to Lesson 1.</p>
        </div>
        <RouteMap stages={stages.map((s) => ({ title: s.title, lessons: s.lessons.map((l) => ({ number: l.number, ready: !!getLesson(l.number) })) }))} />
      </div>
      <section className="band">
        <div>
          <h2>You learn by doing it</h2>
          <p>Here is a piece of F1. An expert says that mangoes are ripe from a softness of 7. Move the line and try to beat the expert. Then let the program try.</p>
          <ol className="how">
            <li><b>Guess first</b>Say what you expect before you see it.</li>
            <li><b>Build it</b>Write real Python in your browser. Nothing to install.</li>
            <li><b>Break it and fix it</b>Find out where it fails, and why.</li>
            <li><b>Prove it, then remember it</b>Do it alone, and again days later.</li>
          </ol>
        </div>
        <DemoView demo="line" />
      </section>
      <h2>The course</h2>
      <p>The lessons with a link are ready. The others are planned and will open one after the other.</p>
      <div className="stages">
        {stages.map((s, i) => (
          <section key={s.title} style={{ "--stage": STAGE_COLOURS[i % STAGE_COLOURS.length] } as React.CSSProperties}>
            <h3>{i < before ? s.title : `Stage ${i - before + 1}: ${s.title}`}</h3>
            {s.lessons[0].number === 0 && <p>A short tour of tokens, attention and context, until the foundation track covers them in depth.</p>}
            <ol className={s.lessons[0].number > 100 ? "track" : undefined} start={s.lessons[0].number % 100}>
              {s.lessons.map(({ number, title }) => <li key={number}>{getLesson(number) ? <><Link href={`/lessons/${number}`} aria-label={`${lessonName(number)}: ${title}`}>{title}</Link><span className="ready-tag">Open</span></> : title}</li>)}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
