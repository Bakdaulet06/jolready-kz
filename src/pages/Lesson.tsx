import { useParams } from "react-router-dom";

// Stub — lesson text + "Start quiz" come on Day 2.
export default function Lesson() {
  const { topicId } = useParams();
  return (
    <section>
      <h1 className="text-2xl font-bold">lesson.title</h1>
      <p className="text-sm opacity-60">{topicId}</p>
    </section>
  );
}
