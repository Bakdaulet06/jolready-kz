// Layer 5 — the player's clock: play / pause / next step / replay / go to a step over a Timeline.
// Time runs on framer-motion's `animate`, like the lesson ScenarioPlayer. With prefers-reduced-motion every
// command jumps straight to where it would stop (no driving).
import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { nextStop, stepAt, type Timeline } from "./timeline.ts";

type Run = { from: number; to: number };
type State = { t: number; active: number; run: Run | null };

const INITIAL: State = { t: 0, active: 0, run: null };

export type Player = {
  t: number;
  /** Index of the step shown (row highlighted); may point past the steps for the «Ждут» row. */
  active: number;
  playing: boolean;
  play(): void;
  pause(): void;
  next(): void;
  replay(): void;
  goTo(step: number): void;
};

/** `autoplay`: the first timeline starts playing at once (e.g. «Показать анимацию» from the quiz). */
export function usePlayer(tl: Timeline | null, { autoplay = false } = {}): Player {
  const reduce = !!useReducedMotion();
  const [state, setState] = useState<State>(() => (autoplay && tl ? { t: 0, active: 0, run: { from: 0, to: tl.end } } : INITIAL));
  // A new timeline (the scene changed) starts over from the first step.
  const [current, setCurrent] = useState(tl);
  if (current !== tl) {
    setCurrent(tl);
    setState(INITIAL);
  }

  const { run } = state;
  useEffect(() => {
    if (!tl || !run) return;
    // Only the run that is still current may finish (a command in between replaced it).
    const finish = () => setState((s) => (s.run === run ? { t: run.to, active: stepAt(tl, run.to, "end"), run: null } : s));
    if (reduce || run.to <= run.from) {
      finish();
      return;
    }
    const controls = animate(run.from, run.to, {
      duration: run.to - run.from,
      ease: "linear",
      onUpdate: (t) => setState((s) => (s.run === run ? { ...s, t, active: stepAt(tl, t, "start") } : s)),
      onComplete: finish,
    });
    return () => controls.stop();
  }, [tl, run, reduce]);

  const start = (from: number, to: number) => setState((s) => ({ ...s, t: from, run: { from, to } }));
  const atEnd = (t: number) => !tl || t >= tl.end - 1e-6;

  return {
    t: state.t,
    active: state.active,
    playing: run !== null,
    play() {
      if (!tl) return;
      const from = atEnd(state.t) ? 0 : state.t;
      start(from, tl.end);
    },
    pause() {
      setState((s) => ({ ...s, run: null }));
    },
    next() {
      if (!tl) return;
      const from = atEnd(state.t) ? 0 : state.t;
      start(from, nextStop(tl, from));
    },
    replay() {
      if (!tl) return;
      start(0, tl.end);
    },
    goTo(step) {
      setState((s) => ({ t: tl?.steps[step] ? tl.steps[step].start : s.t, active: step, run: null }));
    },
  };
}
