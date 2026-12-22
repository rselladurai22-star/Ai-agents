import { Setup } from "@/components/Setup";

export const metadata = { title: "Check your setup" };

export default function Page() {
  return <main id="main" className="page"><h1>Check your setup</h1><p className="lead">Setup problems never count against you.</p><Setup /></main>;
}
