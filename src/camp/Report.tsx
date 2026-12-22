import { asset } from "../catalog";
import type { Journal } from "../journal";
import {
  emptyCamp,
  independent,
  mastered,
  modes,
  weak,
  type Prefs,
} from "./course";
import { skills, questionText, explain } from "./math";
import { Printer } from "lucide-react";

export function CampReport({
  save,
  change,
}: {
  save: Journal;
  change: (patch: Partial<Journal>) => void;
}) {
  const c = save.camp ?? emptyCamp();
  function options<K extends keyof Prefs>(
    label: string,
    k: K,
    pairs: [Prefs[K], string][],
  ) {
    return (
      <div className="cc-pref">
        <b>{label}</b>
        {pairs.map(([v, title]) => (
          <button
            key={v}
            aria-pressed={c.prefs[k] === v}
            onClick={() =>
              change({ camp: { ...c, prefs: { ...c.prefs, [k]: v } } })
            }
          >
            {title}
          </button>
        ))}
      </div>
    );
  }
  const errors = new Map<string, number>();
  for (const a of c.history.slice(-40))
    if (a.reason) errors.set(a.reason, (errors.get(a.reason) ?? 0) + 1);
  const weakNames = weak(c)
    .filter((k) => !mastered(c, k))
    .slice(0, 2);
  return (
    <div className="cc-rpt">
      {options("播报间隔", "speed", [
        ["auto", "自动"],
        ["slow", "慢 1.2 秒"],
        ["normal", "正常 0.6 秒"],
      ])}
      {options("视听项数", "terms", [
        [0, "自动"],
        [2, "2 个"],
        [3, "3 个"],
        [4, "4 个"],
      ])}
      {options("视听范围", "limit", [
        [20, "20 以内"],
        [50, "50 以内"],
        [100, "100 以内"],
      ])}
      <p>设置从下一题生效。连续两道不同的新题独立完成，标记为已独立运用。</p>
      <table>
        <thead>
          <tr>
            <th>方法</th>
            <th>首答对</th>
            <th>独立</th>
            <th>重听</th>
            <th>平均</th>
            <th>最近表现</th>
          </tr>
        </thead>
        <tbody>
          {modes.map((k) => {
            const rows = c.history.filter((a) => a.kind === k),
              n = rows.length,
              last = rows.at(-1);
            return (
              <tr key={k}>
                <td>{skills[k]}</td>
                <td>
                  {n
                    ? rows.filter((a) => a.correct && !a.errors).length +
                      "/" +
                      n
                    : "—"}
                </td>
                <td>{rows.filter(independent).length}</td>
                <td>{rows.reduce((s, a) => s + a.repeats, 0)}</td>
                <td>
                  {n
                    ? Math.round(
                        rows.reduce((s, a) => s + a.ms, 0) / n / 1000,
                      ) + "秒"
                    : "—"}
                </td>
                <td>
                  {!last
                    ? "待练习"
                    : mastered(c, k)
                      ? "已独立运用"
                      : !last.correct
                        ? "待复习"
                        : last.help >= 3
                          ? "跟着示范"
                          : last.help
                            ? "用了提示"
                            : !last.method
                              ? "仅答对结果"
                              : last.repeats
                                ? "重听后完成"
                                : last.errors
                                  ? "自己改对"
                                  : "独立完成"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        建议下次练习
        {weakNames.length
          ? weakNames.map((k) => skills[k]).join("、")
          : "综合模拟"}
        。最近的易错步骤有
        {[...errors]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([s, n]) => s + "（" + n + " 题）")
          .join("、") || "待观察"}
        。
      </p>
      {c.lastTest && (
        <details>
          <summary>
            上次模拟赛 · {c.lastTest.filter((a) => a.correct).length} / 10
            题正确
          </summary>
          {c.lastTest.map((card, i) => (
            <p key={i}>
              {i + 1}. {questionText(card.q)}　{card.correct ? "✓" : "需复习"}
              　作答 {card.response}
              <br />
              {explain(card.q, card.pairs).join("　")}
            </p>
          ))}
        </details>
      )}
      <div className="cc-files">
        {["练习卷", "家长讲解"].map((s, i) => (
          <a
            key={s}
            href={asset("camp/" + (i ? "parent" : "practice") + ".pdf")}
            download={"决赛训练营" + s + ".pdf"}
          >
            <Printer />
            {s} · A4
          </a>
        ))}
      </div>
    </div>
  );
}
