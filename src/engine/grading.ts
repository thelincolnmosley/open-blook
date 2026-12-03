import type { Question } from '../types/study';

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function gradeMultipleChoice(selectedAnswers: string[], question: Question): boolean {
  const expectedSet = new Set(question.correctAnswers.map((a) => a.trim()));
  const selectedSet = new Set(selectedAnswers.map((a) => a.trim()));
  if (expectedSet.size === 0 || selectedSet.size !== expectedSet.size) {
    return false;
  }
  for (const item of expectedSet) {
    if (!selectedSet.has(item)) {
      return false;
    }
  }
  return true;
}

export function gradeTypingAnswer(rawInput: string, question: Question): boolean {
  const normalizedInput = normalizeText(rawInput);
  if (!normalizedInput) return false;

  const mode = question.typingMatchMode ?? 'exact';
  const accepted = question.correctAnswers
    .map(normalizeText)
    .filter((a) => a.length > 0);

  if (accepted.length === 0) return false;

  if (mode === 'contains') {
    return accepted.some((target) => normalizedInput.includes(target));
  }
  return accepted.some((target) => normalizedInput === target);
}

export function calculateRewards(
  correctCount: number,
  bestStreak: number,
  masteredGain: number
): { tokensEarned: number; xpEarned: number } {
  if (correctCount <= 0) {
    return { tokensEarned: 0, xpEarned: 5 };
  }
  const tokensEarned = Math.min(
    500,
    5 + correctCount * 2 + Math.floor(bestStreak / 3) * 3 + Math.max(0, masteredGain) * 2
  );
  const xpEarned = 15 + correctCount * 10 + bestStreak * 4 + Math.max(0, masteredGain) * 15;
  return { tokensEarned, xpEarned };
}
