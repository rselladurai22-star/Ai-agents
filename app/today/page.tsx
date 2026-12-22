import { Today } from "@/components/Today";
import { getOutlines, getSkills } from "@/lib/course";

export const metadata = { title: "Today" };

export default function Page() {
  return <main id="main" className="page"><h1>Today</h1><Today skills={getSkills()} lessons={getOutlines()} /></main>;
}
