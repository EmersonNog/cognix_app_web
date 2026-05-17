export interface QuestionAlternative {
  letter: string;
  text: string;
  fileUrl?: string;
}

export interface QuestionItem {
  id: number;
  statement: string;
  alternatives: QuestionAlternative[];
  subcategory: string;
  discipline: string;
  year?: number;
  alternativesIntroduction?: string;
  answerKey?: string;
  tip?: string;
}

export interface QuestionsPage {
  items: QuestionItem[];
  total?: number;
  limit: number;
  offset: number;
}

export interface SubcategoryItem {
  name: string;
  total: number;
  discipline: string;
}

export interface AttemptPayload {
  question_id: number;
  selected_letter: string;
  discipline: string;
  subcategory: string;
}

export interface AttemptResult {
  question_id: number;
  selected_letter: string;
  is_correct: boolean | null;
  correct_letter?: string;
}

export interface TrainingSessionOverviewItem {
  discipline: string;
  subcategory: string;
  completed: boolean;
  answeredQuestions: number;
  totalQuestions: number;
  progress: number;
  sessionAt?: string;
}

export interface TrainingSessionsOverview {
  completedSessions: number;
  inProgressSessions: number;
  latestSession?: TrainingSessionOverviewItem;
}
