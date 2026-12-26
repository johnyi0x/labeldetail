"use client";

import { useMemo, useState } from "react";
import { GraderMark } from "@/components/grader-mark";
import { formatDate, formatUsd } from "@/lib/format";
import { gradeLabel, sortGrades } from "@/lib/grades";
import type { GradeRow } from "@/lib/types";

export function GradeLadder({ grades }: { grades: GradeRow[] }) {
  const [mode, setMode] = useState<"grade" | "company">("grade");
  const rows = useMemo(() => sortGrades(grades, mode), [grades, mode]);

  return (
    <section>
      <div className="section-head grade-head">
        <h2>Grade ladder</h2>
        <div className="sort-toggle" role="group" aria-label="Sort grades">
          <button
            type="button"
            className={mode === "grade" ? "is-active" : ""}
            onClick={() => setMode("grade")}
          >
            Grade
          </button>
          <button
            type="button"
            className={mode === "company" ? "is-active" : ""}
            onClick={() => setMode("company")}
          >
            Company
          </button>
        </div>
      </div>
      <div className="grade-table-wrap">
        <table className="grade-table">
          <thead>
            <tr>
              <th>Grade</th>
              <th>Price</th>
              <th>Sales</th>
              <th>Last sale</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.grader}-${row.grade}`}>
                <td>
                  <span className="grade-name">
                    <GraderMark grader={row.grader} />
                    <span>
                      {row.grader} {gradeLabel(row)}
                    </span>
                  </span>
                </td>
                <td>{formatUsd(row.median)}</td>
                <td>{row.sales ?? "—"}</td>
                <td>
                  {row.newestSale
                    ? `${formatUsd(row.newestSale.usd)} · ${formatDate(row.newestSale.date)}`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
