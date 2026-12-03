export type QuestionType = 'mc' | 'typing';
export type TypingMatchMode = 'exact' | 'contains';

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  imageUrl?: string;
  answers: string[];
  correctAnswers: string[];
  typingMatchMode?: TypingMatchMode;
  explanation?: string;
}

export interface QuestionSet {
  id: string;
  title: string;
  description: string;
  coverBlookId: string;
  coverColor: string;
  createdAt: number;
  updatedAt: number;
  isStarter?: boolean;
  questions: Question[];
}

export type MasteryTier =
  | 'unknown'
  | 'needs_review'
  | 'familiar'
  | 'proficient'
  | 'mastered';

export interface QuestionMastery {
  questionId: string;
  tier: MasteryTier;
  streak: number;
  correctCount: number;
  incorrectCount: number;
  lastAnsweredAt: number;
  cooldownTurns: number;
}

export type SetMasteryMap = Record<string, QuestionMastery>;

export type TextScale = 'sm' | 'md' | 'lg' | 'xl';

export interface StudySettings {
  sfxEnabled: boolean;
  sfxVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  randomizeAnswers: boolean;
  autoReadAloud: boolean;
  speechRate: number;
  showCorrectOnMiss: boolean;
  textScale: TextScale;
  highContrast: boolean;
}

export interface UserProfile {
  equippedBlookId: string;
  tokens: number;
  xp: number;
  totalCorrect: number;
  totalAnswered: number;
  sessionsCompleted: number;
}

export interface SessionQuestionOutcome {
  questionId: string;
  prompt: string;
  correct: number;
  incorrect: number;
  tierBefore: MasteryTier;
  tierAfter: MasteryTier;
}

export interface SessionResult {
  sessionId: string;
  setId: string;
  setTitle: string;
  startedAt: number;
  endedAt: number;
  totalAnswered: number;
  correctCount: number;
  bestStreak: number;
  tokensEarned: number;
  xpEarned: number;
  startingMasteryPct: number;
  endingMasteryPct: number;
  perQuestion: SessionQuestionOutcome[];
}
