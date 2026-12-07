import { useParams } from "react-router-dom";

// Stub — quiz flow with explanation, fine and risk comes on Day 2.
export default function Quiz() {
  const { topicId } = useParams();
  return (
    <section>
      <h1 className="text-2xl font-bold">quiz.title</h1>
      <p className="text-sm opacity-60">{topicId}</p>
    </section>
  );
}
