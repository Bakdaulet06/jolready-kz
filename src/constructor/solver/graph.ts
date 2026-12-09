// Yield graph → passing steps. An edge goes from the one who goes first (`from`) to the one who yields (`to`).
// Kahn layering: every participant whose "must wait for" list is empty moves in the current step. Two participants
// that conflict always have an edge between them, so one step never holds a conflicting pair.
export type Edge = { from: string; to: string; ruleId: string };

export type Layering = { ok: true; steps: string[][] } | { ok: false; cycle: string[]; cycleEdges: Edge[] };

export function layer(ids: string[], edges: Edge[]): Layering {
  const waitsFor = new Map(ids.map((id) => [id, new Set<string>()]));
  for (const e of edges) waitsFor.get(e.to)?.add(e.from);

  const remaining = [...ids];
  const steps: string[][] = [];
  while (remaining.length > 0) {
    const step = remaining.filter((id) => waitsFor.get(id)!.size === 0);
    if (step.length === 0) {
      const cycle = findCycle(remaining, waitsFor);
      const cycleEdges = cycle.map((id, i) => edges.find((e) => e.to === id && e.from === cycle[(i + 1) % cycle.length])!);
      return { ok: false, cycle, cycleEdges };
    }
    steps.push(step);
    for (const id of step) remaining.splice(remaining.indexOf(id), 1);
    for (const set of waitsFor.values()) for (const id of step) set.delete(id);
  }
  return { ok: true, steps };
}

/** One cycle among `nodes`, as [a, b, c…] where each waits for the next (and the last for the first). */
function findCycle(nodes: string[], waitsFor: Map<string, Set<string>>): string[] {
  const state = new Map<string, "open" | "done">();
  const stack: string[] = [];

  const visit = (id: string): string[] | null => {
    state.set(id, "open");
    stack.push(id);
    for (const next of waitsFor.get(id)!) {
      if (!nodes.includes(next)) continue;
      if (state.get(next) === "open") return stack.slice(stack.indexOf(next));
      if (!state.has(next)) {
        const found = visit(next);
        if (found) return found;
      }
    }
    stack.pop();
    state.set(id, "done");
    return null;
  };

  for (const id of nodes) {
    if (state.has(id)) continue;
    const found = visit(id);
    if (found) return found;
  }
  return [];
}
