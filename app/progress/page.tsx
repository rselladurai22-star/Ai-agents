import { ProgressTable } from "@/components/ProgressTable";
import { getOutlines, getSkills } from "@/lib/course";

export const metadata = { title: "Progress" };

export default function Page() {
  return (
    <main id="main" className="page">
      <h1>What you can do</h1>
      <p className="lead">Only work you did without hints or the solution counts here.</p>
      <ProgressTable skills={getSkills()} lessons={getOutlines()} />
      <h2>What each status means</h2>
      <dl>
        <dt>Learning</dt><dd>You have started, and haven’t finished a coding task yet.</dd>
        <dt>Practising</dt><dd>You have finished at least one coding task.</dd>
        <dt>Demonstrated</dt><dd>You built a project alone and passed the lesson evaluation.</dd>
        <dt>Retained</dt><dd>You also solved an unseen problem, without help, at least 14 days after you last practised.</dd>
        <dt>Needs review</dt><dd>You missed the last review, or it has waited too long.</dd>
      </dl>
    </main>
  );
}
