import type { GradeRow } from "@/lib/types";

export const GRADER_LOGOS: Record<string, string> = {
  PSA: "/logos/psa_logo.jpeg",
  BGS: "/logos/bgs_logo.jpg",
  CGC: "/logos/cgc_logo.jpeg",
  TAG: "/logos/tag_logo.jpeg",
  ACE: "/logos/ace_logo.jpeg",
};

const COMPANY_ORDER = ["BGS", "PSA", "CGC", "TAG", "ACE", "SGC"];

export function gradeLabel(row: GradeRow): string {
  if (row.grader === "BGS" && /black label/i.test(row.grade)) return "Black Label";
  return row.grade;
}

export function gradeRank(row: GradeRow): number {
  const grade = row.grade.toLowerCase();
  if (row.grader === "BGS" && grade.includes("black")) return 1000;
  if (grade.includes("pristine")) return 990;
  const numeric = Number.parseFloat(grade);
  return Number.isFinite(numeric) ? numeric * 10 : 0;
}

function companyRank(grader: string): number {
  const index = COMPANY_ORDER.indexOf(grader);
  return index === -1 ? COMPANY_ORDER.length : index;
}

export function sortGrades(rows: GradeRow[], mode: "grade" | "company"): GradeRow[] {
  return [...rows].sort((a, b) => {
    if (mode === "company") {
      const company = companyRank(a.grader) - companyRank(b.grader);
      if (company !== 0) return company;
      return gradeRank(b) - gradeRank(a);
    }
    const rank = gradeRank(b) - gradeRank(a);
    if (rank !== 0) return rank;
    return companyRank(a.grader) - companyRank(b.grader);
  });
}
