import {
  alternate,
  lockPuzzle,
  generate,
  blank,
  check,
  routeKey,
  skills,
  type Pick,
  type Puzzle,
  type Entry,
} from "./gameLogic";
import { validSession, unlocked, type Session } from "./toys/adventure";
import { legacyIds, relics } from "./catalog";

import { emptyCamp, loadCamp, type CampSave } from "./camp/course";
export const KEY = "toy-island-v2";
const OLD_KEY = "dino-rescue-math-save";
export type Run = {
  split?: 1 | 2;
  demo?: boolean;
  step: number;
  q: Puzzle;
  pick: Pick;
  attempts: number;
  hint: number;
  solved: boolean;
  first: number[];
  seeking: boolean;
  extra: boolean;
};
export type Journal = {
  version: 2;
  retained?: number[];
  camp?: CampSave;
  // Only set on a separate, in-memory parent trial. Never restored from storage.
  trial?: true;
  done: number[];
  active: number;
  runs: Record<number, Run>;
  sessions: Record<number, Session>;
  history: Entry[];
  gems: string[];
  buddy: number;
  music: boolean;
  voice: boolean;
  old: { buddies: number[]; buildings: string[]; rounds: number; best: number };
};
const list = (v: unknown, n: number): number[] =>
  Array.isArray(v)
    ? [
        ...new Set<number>(
          v.filter((i) => Number.isInteger(i) && i >= 0 && i < n),
        ),
      ]
    : [];
const count = (v: unknown) =>
  typeof v === "number" && Number.isInteger(v) && v > 0 ? v : 0;
function valid(run: Run) {
  return (
    run &&
    run.q &&
    Object.hasOwn(skills, run.q.skill) &&
    Array.isArray(run.q.cards) &&
    Array.isArray(run.q.hints) &&
    typeof run.q.equation === "string" &&
    typeof run.q.story === "string" &&
    Array.isArray(run.q.parts) &&
    Array.isArray(run.pick?.ids) &&
    typeof run.pick?.digits === "string" &&
    Array.isArray(run.first) &&
    [0, 1, 2].includes(run.step)
  );
}
function blankJournal(): Journal {
  return {
    version: 2,
    done: [],
    active: 0,
    runs: {},
    sessions: {},
    history: [],
    gems: [],
    buddy: 0,
    music: true,
    voice: true,
    old: { buddies: [], buildings: [], rounds: 0, best: 0 },
  };
}
export type ResetKind = "levels" | "records" | "all";
export function resetProgress(save: Journal, kind: ResetKind): Journal {
  if (kind === "records")
    return {
      ...save,
      ...(save.camp
        ? { camp: { ...save.camp, history: [], lastTest: undefined } }
        : {}),
      history: [],
      old: { ...save.old, rounds: 0, best: 0 },
    };
  const fresh = {
    ...blankJournal(),
    ...(save.camp ? { camp: emptyCamp(save.camp.prefs) } : {}),
    music: save.music,
    voice: save.voice,
  };
  if (kind === "all") return fresh;
  return {
    ...fresh,
    ...(save.camp
      ? {
          camp: {
            ...emptyCamp(save.camp.prefs),
            history: save.camp.history,
            lastTest: save.camp.lastTest,
          },
        }
      : {}),
    retained: collection(save),
    buddy: save.buddy,
    history: save.history,
    old: save.old,
  };
}
export function trialJournal(save: Journal): Journal {
  return {
    ...resetProgress(save, "all"),
    trial: true,
    buddy: save.buddy,
    retained: collection(save),
  };
}
export function load(storage?: Storage): Journal {
  const out = blankJournal();
  try {
    const db = storage ?? localStorage;
    const data = JSON.parse(db.getItem(KEY) ?? "null");
    const saved = data?.version === 2;
    const old = saved ? data.old : JSON.parse(db.getItem(OLD_KEY) ?? "null");
    if (old) {
      const ids = saved
        ? old.buddies
        : legacyIds.map((id, i) => (old.unlockedIds?.includes?.(id) ? i : -1));
      const buildings = old.buildings ?? old.baseRewardIds;
      out.old = {
        buddies: list(ids, 5),
        rounds: count(old.rounds ?? old.roundsPlayed),
        best: count(old.best ?? old.bestScore),
        buildings: Object.keys(relics).filter((s) => buildings?.includes?.(s)),
      };
    }
    if (saved) {
      const camp = loadCamp(data.camp);
      if (camp) out.camp = camp;
      out.done = list(data.done, 21);
      out.history = Array.isArray(data.history)
        ? data.history.filter(
            (e: Entry) =>
              e &&
              typeof e.key === "string" &&
              Object.hasOwn(skills, e.skill) &&
              Number.isFinite(e.time),
          )
        : [];
      out.gems = Array.isArray(data.gems)
        ? data.gems.filter((s: unknown) => typeof s === "string")
        : [];
      out.music = data.music !== false;
      out.voice = data.voice !== false;
      if (Array.isArray(data.retained)) out.retained = list(data.retained, 12);
      out.buddy = collection(out).includes(data.buddy) ? data.buddy : 0;
      for (let i = 0; i <= 20; i++)
        if (valid(data.runs?.[i])) out.runs[i] = data.runs[i];
      for (let i = 0; i < 20; i++) {
        if (!out.runs[i] && validSession(data.sessions?.[i], i))
          out.sessions[i] = data.sessions[i];
      }
      if (
        Number.isInteger(data.active) &&
        data.active >= 0 &&
        data.active <= 20
      )
        out.active = data.active;
    }
  } catch {
    /* Memory-only play is supported when storage is disabled. */
  }
  return out;
}
export const completed = (s: Journal) => s.done.filter((i) => i < 20).length;
export const bonusOpen = (s: Journal) =>
  !!s.trial || s.gems.length > 0 || completed(s) >= 4;
export const collection = (s: Journal) => {
  const n = completed(s);
  const earned = [1, 3, 5, 7, 9, 11, 13, 15, 17, 20].filter(
    (t) => t <= n,
  ).length;
  return [
    ...new Set([
      ...Array.from({ length: 2 + earned }, (_, i) => i),
      ...(s.retained ?? []),
      ...s.old.buddies,
    ]),
  ];
};
export function nextChallenge(s: Journal) {
  // Let a child start with either basic game and still finish the same area.
  const base = s.active < 20 ? s.active - (s.active % 4) : 0;
  return Array.from({ length: 20 }, (_, i) => (base + i) % 20).find(
    (i) => !s.done.includes(i) && unlocked(s, i),
  );
}
export function nextLevel(s: Journal) {
  if (s.runs[s.active] || s.sessions[s.active]) return s.active;
  const next = nextChallenge(s);
  if (
    s.active < 20 &&
    next !== undefined &&
    Math.floor(s.active / 4) === Math.floor(next / 4)
  )
    return next;
  const pending = Object.keys({ ...s.runs, ...s.sessions });
  if (pending.length) return Number(pending[0]);
  return next ?? (s.done.includes(20) ? 0 : 20);
}
function fresh(s: Journal, level: number, step: number): Run {
  return {
    step,
    split: undefined,
    demo: false,
    q: generate(level, step, s.history),
    pick: blank(),
    attempts: 0,
    hint: 0,
    solved: false,
    first: [],
    seeking: false,
    extra: false,
  };
}
export function openLevel(s: Journal, level: number, trialStep?: number) {
  if (
    level < 0 ||
    level > 20 ||
    (level === 20
      ? !bonusOpen(s)
      : level % 4 !== 0 && !s.done.includes(level - 1))
  )
    return s;
  return {
    ...s,
    active: level,
    runs: {
      ...s.runs,
      [level]:
        s.trial && trialStep !== undefined
          ? fresh(s, level, trialStep)
          : (s.runs[level] ?? fresh(s, level, 0)),
    },
  };
}
export function update(s: Journal, patch: Partial<Run>): Journal {
  return {
    ...s,
    runs: { ...s.runs, [s.active]: { ...s.runs[s.active], ...patch } },
  };
}
export function currentPuzzle(r: Run) {
  if (r.seeking) return alternate(r.q, r.first);
  return r.split && !r.solved ? lockPuzzle(r.q, r.split === 2) : r.q;
}
export function submit(s: Journal): Journal {
  const level = s.active;
  const r = s.runs[level];
  if (r.solved) return s;
  if (!check(currentPuzzle(r), r.pick))
    return update(s, { attempts: r.attempts + 1 });
  if (r.split === 1)
    return update(s, {
      split: 2,
      pick: blank(),
      demo: r.hint === 4 || r.demo,
      hint: 0,
    });
  if (r.seeking) {
    if (routeKey(r.q, r.first) === routeKey(r.q, r.pick.ids)) return s;
    const history = s.history.slice();
    const index = history.findLastIndex(
      (e) => e.level === level && e.key === r.q.key,
    );
    if (index >= 0) history[index] = { ...history[index], extra: true };
    const gems = Array.from(new Set([...s.gems, level + "-" + r.step]));
    return update(
      { ...s, gems, history },
      { solved: true, extra: true, seeking: false },
    );
  }
  const entry: Entry = {
    skill: r.q.skill,
    time: Date.now(),
    key: r.q.key,
    extra: false,
    level,
    result:
      r.hint >= 4 || r.demo
        ? "demo"
        : r.hint || r.split
          ? "hint"
          : r.attempts
            ? "retry"
            : "solo",
  };
  const history = [...s.history, entry].slice(-2000);
  return update({ ...s, history }, { solved: true, first: r.pick.ids });
}
export function advance(s: Journal) {
  const r = s.runs[s.active];
  if (!r || (!r.solved && !r.seeking)) return s;
  if (r.step < 2) return update(s, fresh(s, s.active, r.step + 1));
  const runs = { ...s.runs };
  delete runs[s.active];
  return { ...s, runs, done: Array.from(new Set([...s.done, s.active])) };
}
export function stats(s: Journal, time = Date.now()) {
  const cutoff = new Date(time);
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 6);
  const week = s.history.filter((e) => e.time >= cutoff.getTime());
  return Object.entries(skills)
    .map(([skill, label]) => {
      const rows = week.filter((e) => e.skill === skill);
      const n = (type: Entry["result"]) =>
        rows.filter((e) => e.result === type).length;
      return {
        label,
        total: rows.length,
        solo: n("solo"),
        retry: n("retry"),
        hint: n("hint"),
        demo: n("demo"),
        extra: rows.filter((e) => e.extra).length,
      };
    })
    .filter((e) => e.total);
}
