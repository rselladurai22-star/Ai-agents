import { ReviewSession } from "@/components/ReviewSession";
import { getReviewContent, getSkills } from "@/lib/course";

export const metadata = { title: "Review" };

export default function Page() {
  return <main id="main" className="page"><ReviewSession skills={getSkills()} content={getReviewContent()} /></main>;
}
