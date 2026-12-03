import type { MasteryTier, Question, QuestionMastery, SetMasteryMap } from '../types/study';

export const TIER_ORDER: MasteryTier[] = [
  'unknown',
  'needs_review',
  'familiar',
  'proficient',
  'mastered',
];

export const TIER_LABELS: Record<MasteryTier, string> = {
  unknown: 'Unknown',
  needs_review: 'Needs Review',
  familiar: 'Familiar',
  proficient: 'Proficient',
  mastered: 'Mastered',
};

export const TIER_COLORS: Record<MasteryTier, string> = {
  unknown: '#94a3b8',
  needs_review: '#e53935',
  familiar: '#f29c11',
  proficient: '#2582c4',
  mastered: '#4bc22e',
};

const TIER_WEIGHTS: Record<MasteryTier, number> = {
  unknown: 0,
  needs_review: 0.15,
  familiar: 0.4,
  proficient: 0.7,
  mastered: 1,
};

export function defaultQuestionMastery(questionId: string): QuestionMastery {
  return {
    questionId,
    tier: 'unknown',
    streak: 0,
    correctCount: 0,
    incorrectCount: 0,
    lastAnsweredAt: 0,
    cooldownTurns: 0,
  };
}

export function createInitialMastery(questions: Question[]): SetMasteryMap {
  const map: SetMasteryMap = {};
  for (const q of questions) {
    map[q.id] = defaultQuestionMastery(q.id);
  }
  return map;
}

export function ensureMasteryMap(questions: Question[], existing?: SetMasteryMap): SetMasteryMap {
  const next: SetMasteryMap = {};
  for (const q of questions) {
    next[q.id] = existing?.[q.id] ? { ...existing[q.id] } : defaultQuestionMastery(q.id);
  }
  return next;
}

function nextTierOnCorrect(current: MasteryTier): MasteryTier {
  switch (current) {
    case 'unknown':
    case 'needs_review':
      return 'familiar';
    case 'familiar':
      return 'proficient';
    case 'proficient':
    case 'mastered':
      return 'mastered';
  }
}

export function recordAnswer(
  map: SetMasteryMap,
  questionId: string,
  isCorrect: boolean,
  now = Date.now()
): {
  nextMap: SetMasteryMap;
  tierBefore: MasteryTier;
  tierAfter: MasteryTier;
  leveledUp: boolean;
} {
  const nextMap: SetMasteryMap = {};
  for (const [id, entry] of Object.entries(map)) {
    nextMap[id] = {
      ...entry,
      cooldownTurns: id === questionId ? entry.cooldownTurns : Math.max(0, entry.cooldownTurns - 1),
    };
  }

  const prev = nextMap[questionId] ?? defaultQuestionMastery(questionId);
  const tierBefore = prev.tier;
  const tierAfter: MasteryTier = isCorrect ? nextTierOnCorrect(tierBefore) : 'needs_review';

  nextMap[questionId] = {
    questionId,
    tier: tierAfter,
    streak: isCorrect ? prev.streak + 1 : 0,
    correctCount: prev.correctCount + (isCorrect ? 1 : 0),
    incorrectCount: prev.incorrectCount + (isCorrect ? 0 : 1),
    lastAnsweredAt: now,
    cooldownTurns: isCorrect ? 0 : 2,
  };

  const leveledUp =
    TIER_ORDER.indexOf(tierAfter) > TIER_ORDER.indexOf(tierBefore);

  return {
    nextMap,
    tierBefore,
    tierAfter,
    leveledUp,
  };
}

export function selectNextQuestion(
  questions: Question[],
  map: SetMasteryMap,
  lastQuestionId: string | null,
  onlyQuestionIds?: Set<string> | null
): Question {
  const pool = onlyQuestionIds
    ? questions.filter((q) => onlyQuestionIds.has(q.id))
    : questions;
  const activePool = pool.length > 0 ? pool : questions;

  if (activePool.length === 1) {
    return activePool[0];
  }

  const getEntry = (q: Question) => map[q.id] ?? defaultQuestionMastery(q.id);
  const withoutImmediateRepeat = (list: Question[]) => {
    const filtered = list.filter((q) => q.id !== lastQuestionId);
    return filtered.length > 0 ? filtered : list;
  };

  // 1. Due needs_review (cooldownTurns === 0)
  const dueReview = withoutImmediateRepeat(
    activePool.filter((q) => {
      const m = getEntry(q);
      return m.tier === 'needs_review' && m.cooldownTurns === 0;
    })
  );
  if (dueReview.length > 0) {
    return dueReview.sort((a, b) => getEntry(a).lastAnsweredAt - getEntry(b).lastAnsweredAt)[0];
  }

  // 2. Unknown questions (steady introduction)
  const unknowns = withoutImmediateRepeat(
    activePool.filter((q) => getEntry(q).tier === 'unknown')
  );
  if (unknowns.length > 0) {
    return unknowns[0];
  }

  // 3. Familiar (oldest answered first)
  const familiars = withoutImmediateRepeat(
    activePool.filter((q) => getEntry(q).tier === 'familiar')
  );
  if (familiars.length > 0) {
    return familiars.sort((a, b) => getEntry(a).lastAnsweredAt - getEntry(b).lastAnsweredAt)[0];
  }

  // 4. Proficient (oldest answered first)
  const proficients = withoutImmediateRepeat(
    activePool.filter((q) => getEntry(q).tier === 'proficient')
  );
  if (proficients.length > 0) {
    return proficients.sort((a, b) => getEntry(a).lastAnsweredAt - getEntry(b).lastAnsweredAt)[0];
  }

  // 5. Remaining needs_review still on cooldown (if only missed items left)
  const anyReview = withoutImmediateRepeat(
    activePool.filter((q) => getEntry(q).tier === 'needs_review')
  );
  if (anyReview.length > 0) {
    return anyReview.sort((a, b) => getEntry(a).cooldownTurns - getEntry(b).cooldownTurns)[0];
  }

  // 6. Mastered (least recently reviewed)
  const mastered = withoutImmediateRepeat(activePool);
  return mastered.sort((a, b) => getEntry(a).lastAnsweredAt - getEntry(b).lastAnsweredAt)[0];
}

export interface MasteryStats {
  total: number;
  counts: Record<MasteryTier, number>;
  masteryPct: number;
  isFullyMastered: boolean;
}

export function computeMasteryStats(questions: Question[], map: SetMasteryMap): MasteryStats {
  const counts: Record<MasteryTier, number> = {
    unknown: 0,
    needs_review: 0,
    familiar: 0,
    proficient: 0,
    mastered: 0,
  };

  if (questions.length === 0) {
    return { total: 0, counts, masteryPct: 0, isFullyMastered: false };
  }

  let weightedSum = 0;
  for (const q of questions) {
    const tier = map[q.id]?.tier ?? 'unknown';
    counts[tier] += 1;
    weightedSum += TIER_WEIGHTS[tier];
  }

  const isFullyMastered = counts.mastered === questions.length;
  const rawPct = Math.round((weightedSum / questions.length) * 100);
  const masteryPct = isFullyMastered ? 100 : Math.min(99, rawPct);

  return {
    total: questions.length,
    counts,
    masteryPct,
    isFullyMastered,
  };
}
