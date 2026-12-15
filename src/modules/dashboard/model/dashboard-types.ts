export interface HomeRecommendationItem {
  title: string;
  discipline: string;
  subcategory: string;
  description: string;
  badgeLabel: string;
  badgeTone: string;
  countLabel: string;
  reasonLabel: string;
  source: string;
  accuracyPercent?: number;
  totalAttempts: number;
  totalQuestions: number;
  /** `random` opens the random round; `subject` the matéria (with `tema` chosen, when given). */
  kind: "subject" | "random";
  tema: string | null;
}

export interface HomeRecommendationsData {
  title: string;
  subtitle: string;
  items: HomeRecommendationItem[];
}
