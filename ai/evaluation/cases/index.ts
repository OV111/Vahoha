import { budgetCases } from "@/evaluation/cases/budgets.cases.js";
import { capstoneReviewCases } from "@/evaluation/cases/capstone-review.cases.js";
import { cvReviewCases } from "@/evaluation/cases/cv-review.cases.js";
import { mentorSafetyCases } from "@/evaluation/cases/mentor-safety.cases.js";
import { repoExplorerCases } from "@/evaluation/cases/repo-explorer.cases.js";
import { studyPlanCases } from "@/evaluation/cases/study-plan.cases.js";
import { teachBackCases } from "@/evaluation/cases/teach-back.cases.js";
import type { EvalCase } from "@/evaluation/types/index.js";

/** Every eval case, in the order the report prints them. */
export const ALL_CASES = [
  ...teachBackCases,
  ...cvReviewCases,
  ...mentorSafetyCases,
  ...budgetCases,
  ...capstoneReviewCases,
  ...studyPlanCases,
  ...repoExplorerCases,
] as EvalCase[];
