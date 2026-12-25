import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className="page">
      <h1>This page doesn’t exist</h1>
      <p className="lead">The address may have a typing mistake, or the lesson isn’t ready yet. Your work is safe.</p>
      <p className="actions"><Link className="button primary" href="/today">Go to Today</Link><Link className="button" href="/">See the course</Link></p>
    </main>
  );
}
