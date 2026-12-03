import { describe, expect, it } from 'vitest';
import {
  calculateRewards,
  gradeMultipleChoice,
  gradeTypingAnswer,
} from '../grading';
import type { Question } from '../../types/study';

describe('Grading & Rewards', () => {
  it('grades single-correct and multi-correct multiple choice questions accurately', () => {
    const single: Question = {
      id: '1',
      type: 'mc',
      prompt: 'Capital of France?',
      answers: ['Paris', 'Lyon', 'Nice', 'Marseille'],
      correctAnswers: ['Paris'],
    };
    expect(gradeMultipleChoice(['Paris'], single)).toBe(true);
    expect(gradeMultipleChoice(['Lyon'], single)).toBe(false);

    const multi: Question = {
      id: '2',
      type: 'mc',
      prompt: 'Select primes',
      answers: ['2', '3', '4', '6'],
      correctAnswers: ['2', '3'],
    };
    expect(gradeMultipleChoice(['3', '2'], multi)).toBe(true);
    expect(gradeMultipleChoice(['2'], multi)).toBe(false);
    expect(gradeMultipleChoice(['2', '3', '4'], multi)).toBe(false);
  });

  it('grades typing answers with normalization, diacritics tolerance, and exact vs contains modes', () => {
    const exactQ: Question = {
      id: '3',
      type: 'typing',
      prompt: 'Translate tomorrow',
      answers: [],
      correctAnswers: ['mañana', 'manana'],
      typingMatchMode: 'exact',
    };
    expect(gradeTypingAnswer('  Mañana  ', exactQ)).toBe(true);
    expect(gradeTypingAnswer('MANANA', exactQ)).toBe(true);
    expect(gradeTypingAnswer('hoy', exactQ)).toBe(false);

    const containsQ: Question = {
      id: '4',
      type: 'typing',
      prompt: 'Enzyme?',
      answers: [],
      correctAnswers: ['DNA polymerase'],
      typingMatchMode: 'contains',
    };
    expect(gradeTypingAnswer('It is DNA polymerase III', containsQ)).toBe(true);
    expect(gradeTypingAnswer('RNA helicase', containsQ)).toBe(false);
  });

  it('calculates positive tokens and xp on answered sessions', () => {
    const zero = calculateRewards(0, 0, 0);
    expect(zero.tokensEarned).toBe(0);
    expect(zero.xpEarned).toBeGreaterThan(0);

    const active = calculateRewards(8, 6, 3);
    expect(active.tokensEarned).toBeGreaterThan(15);
    expect(active.xpEarned).toBeGreaterThan(100);
  });
});
