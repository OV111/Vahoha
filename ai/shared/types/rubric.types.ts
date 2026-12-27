/** A teach-back rubric as the backend serves it (backend/services/mastery/rubricService.js). Authored content, not learner data. */
export interface RubricLevel {
  score: number;
  description: string;
}

export interface RubricCriterion {
  id: string;
  label: string;
  description: string;
  levels: RubricLevel[];
}

export interface RubricMisconception {
  id: string;
  description: string;
}

export interface Rubric {
  topic: string;
  criteria: RubricCriterion[];
  misconceptions: RubricMisconception[];
}
