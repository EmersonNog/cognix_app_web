export interface ProfileDisciplineStat {
  discipline: string;
  count: number;
}

export interface ProfileRecentActivityDay {
  date: string;
  active: boolean;
  isToday: boolean;
}

export interface ProfileRecentCompletedSession {
  discipline: string;
  subcategory: string;
  answeredQuestions: number;
  totalQuestions: number;
  correctAnswers: number;
  accuracyPercent: number;
  completedAt?: string;
}

export interface ProfileSubcategoryInsight {
  discipline: string;
  subcategory: string;
  accuracyPercent: number;
  totalAttempts: number;
  totalCorrect: number;
}

export interface ProfilePerformanceInsight {
  title: string;
  summary: string;
  priority: string;
  riskLevel: string;
  nextAction: string;
  confidence: number;
  generatedAt?: string;
}

export interface ProfileAvatarStoreItem {
  seed: string;
  title: string;
  theme: string;
  rarity: string;
  costCoins: number;
  costHalfUnits: number;
  owned: boolean;
  equipped: boolean;
  affordable: boolean;
  isDefault: boolean;
}

export interface ProfileScoreData {
  score: number;
  exactScore: number;
  level: string;
  coinsBalance: number;
  coinsHalfUnits: number;
  equippedAvatarSeed: string;
  ownedAvatarSeeds: string[];
  avatarStore: ProfileAvatarStoreItem[];
  recentIndex: number;
  recentIndexReady: boolean;
  questionsAnswered: number;
  uniqueQuestionsAnswered: number;
  questionBankTotal: number;
  disciplinesCovered: number;
  totalCorrect: number;
  accuracyPercent: number;
  completedSessions: number;
  totalStudySeconds: number;
  activeDaysLast30: number;
  currentStreakDays: number;
  recentActivityWindow: ProfileRecentActivityDay[];
  recentCompletedSessionsPreview: ProfileRecentCompletedSession[];
  consistencyWindowDays: number;
  lastActivityAt?: string;
  nextLevel?: string;
  pointsToNextLevel: number;
  questionsByDiscipline: ProfileDisciplineStat[];
  strongestSubcategory?: ProfileSubcategoryInsight;
  weakestSubcategory?: ProfileSubcategoryInsight;
  attentionSubcategoriesCount: number;
  attentionAccuracyThreshold: number;
  aiInsight?: ProfilePerformanceInsight;
}

export type ProfileAvatarEconomy = Pick<
  ProfileScoreData,
  "coinsBalance" | "coinsHalfUnits" | "equippedAvatarSeed" | "ownedAvatarSeeds" | "avatarStore"
>;

export interface AvatarSelectResult {
  status: string;
  missingCoins: number;
  economy: ProfileAvatarEconomy;
}
