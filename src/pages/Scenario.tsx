import { useParams } from "react-router-dom";

// Stub — ScenarioPlayer goes here (Day 1, step 8).
export default function Scenario() {
  const { id } = useParams();
  return (
    <section>
      <h1 className="text-2xl font-bold">scenario.title</h1>
      <p className="text-sm opacity-60">{id}</p>
    </section>
  );
}
