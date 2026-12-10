import { ObjectId, type Collection, type Db } from "mongodb";

export interface LearnerProgressDocument {
  _id: ObjectId;
  userId: ObjectId;
  activePath?: string | null;
  currentLayer?: string | number | null;
  completedLayers?: string[];
  skillLevel?: string;
  streak?: number;
  xpTotal?: number;
  setup?: Record<string, unknown>;
  lastActiveAt?: Date;
  lastLearningDay?: string;
  streakTimeZone?: string;
  layerProgress?: Record<string, string>;
  updatedAt?: Date;
}

export interface ExamResultDocument {
  _id: ObjectId;
  userId: ObjectId;
  path?: string | null;
  layer?: string | null;
  score: number;
  passed: boolean;
  totalQuestions?: number;
  correctAnswers?: number;
  missedTopics?: string[];
  missedTopicSlugs?: string[];
  timeTakenSecs?: number;
  takenAt: Date;
}

export interface LearnerMasteryDocument {
  _id: ObjectId;
  userId: ObjectId;
  slug: string;
  title?: string;
  path?: string | null;
  layer?: string | null;
  status?: string;
  failCount?: number;
  examScore?: number | null;
  teachBackScore?: number | null;
  misconceptions?: string[];
  lastEvidenceAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface WeakSpotDocument {
  _id: ObjectId;
  userId: ObjectId;
  topic: string;
  slug?: string;
  path?: string | null;
  layer?: string | null;
  source?: string;
  failCount: number;
  resolvedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface RoadmapSource {
  label?: string;
  title?: string;
  platform?: string;
  url?: string;
  type?: string;
  [key: string]: unknown;
}

export interface RoadmapLayerDocument {
  _id: ObjectId;
  layerId: string;
  trackId: string;
  categoryId?: string;
  title?: string;
  description?: string;
  order?: number;
  requires?: string[];
  required?: boolean;
  stage?: string | null;
  techs?: string[];
  topics?: string[];
  resources?: RoadmapSource[];
  practicePrompt?: string | null;
  estimatedTime?: string | null;
  updatedAt?: Date;
}

export interface RoadmapTrackDocument {
  _id: ObjectId;
  trackId: string;
  categoryId?: string;
  title?: string;
  techs?: string[];
  available?: boolean;
  order?: number;
  layerCount?: number;
  updatedAt?: Date;
}

/**
 * Add a key only when a feature needs to read it, using the exact backend name:
 * users, challenges, challenge_attempts, challengeResults, capstone_briefs,
 * capstone_attempts, capstone_submissions, capstone_reviews, capstone_defenses,
 * libraryResources, libraryConcepts. Backend collections stay read-only; AI-owned
 * collections use the `ai` prefix: aiLearnerInsights, aiUsage, aiCheckpoints, aiEvents.
 */
export interface AiCollections {
  userProgress: Collection<LearnerProgressDocument>;
  examHistory: Collection<ExamResultDocument>;
  learnerMastery: Collection<LearnerMasteryDocument>;
  weakSpots: Collection<WeakSpotDocument>;
  roadmapLayers: Collection<RoadmapLayerDocument>;
  roadmapTracks: Collection<RoadmapTrackDocument>;
}

export const getCollections = (db: Db): AiCollections => ({
  userProgress: db.collection<LearnerProgressDocument>("userProgress"),
  examHistory: db.collection<ExamResultDocument>("examHistory"),
  learnerMastery: db.collection<LearnerMasteryDocument>("learnerMastery"),
  weakSpots: db.collection<WeakSpotDocument>("weakSpots"),
  roadmapLayers: db.collection<RoadmapLayerDocument>("roadmap_layers"),
  roadmapTracks: db.collection<RoadmapTrackDocument>("roadmap_tracks"),
});

export const toObjectId = (id: string): ObjectId => {
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new Error("Invalid ObjectId");
  return new ObjectId(id);
};
