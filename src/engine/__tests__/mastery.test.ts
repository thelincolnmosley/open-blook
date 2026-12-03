import { describe, expect, it } from 'vitest';
import {
  computeMasteryStats,
  createInitialMastery,
  recordAnswer,
  selectNextQuestion,
} from '../mastery';
import type { Question } from '../../types/study';

const SAMPLE_QUESTIONS: Question[] = [
  { id: 'q1', type: 'mc', prompt: 'Q1', answers: ['A', 'B'], correctAnswers: ['A'] },
  { id: 'q2', type: 'mc', prompt: 'Q2', answers: ['A', 'B'], correctAnswers: ['A'] },
  { id: 'q3', type: 'mc', prompt: 'Q3', answers: ['A', 'B'], correctAnswers: ['A'] },
  { id: 'q4', type: 'mc', prompt: 'Q4', answers: ['A', 'B'], correctAnswers: ['A'] },
];

describe('Adaptive Mastery Engine', () => {
  it('progresses through unknown -> familiar -> proficient -> mastered on consecutive correct answers', () => {
    let map = createInitialMastery(SAMPLE_QUESTIONS);

    const r1 = recordAnswer(map, 'q1', true, 100);
    expect(r1.tierBefore).toBe('unknown');
    expect(r1.tierAfter).toBe('familiar');
    expect(r1.leveledUp).toBe(true);
    map = r1.nextMap;

    const r2 = recordAnswer(map, 'q1', true, 200);
    expect(r2.tierAfter).toBe('proficient');
    map = r2.nextMap;

    const r3 = recordAnswer(map, 'q1', true, 300);
    expect(r3.tierAfter).toBe('mastered');
    map = r3.nextMap;

    const r4 = recordAnswer(map, 'q1', true, 400);
    expect(r4.tierAfter).toBe('mastered');
    expect(r4.nextMap.q1.streak).toBe(4);
  });

  it('drops any tier to needs_review on incorrect answer and sets cooldownTurns = 2', () => {
    let map = createInitialMastery(SAMPLE_QUESTIONS);
    map = recordAnswer(map, 'q1', true, 100).nextMap;
    map = recordAnswer(map, 'q1', true, 200).nextMap;
    expect(map.q1.tier).toBe('proficient');

    const miss = recordAnswer(map, 'q1', false, 300);
    expect(miss.tierAfter).toBe('needs_review');
    expect(miss.nextMap.q1.cooldownTurns).toBe(2);
    expect(miss.nextMap.q1.streak).toBe(0);

    // Next 2 turns on other questions decrement q1 cooldown to 0
    let m2 = recordAnswer(miss.nextMap, 'q2', true, 400).nextMap;
    expect(m2.q1.cooldownTurns).toBe(1);
    m2 = recordAnswer(m2, 'q3', true, 500).nextMap;
    expect(m2.q1.cooldownTurns).toBe(0);

    // Now q1 (due needs_review) is prioritized over remaining unknown q4
    const nextQ = selectNextQuestion(SAMPLE_QUESTIONS, m2, 'q3');
    expect(nextQ.id).toBe('q1');
  });

  it('avoids immediate back-to-back repeats when alternatives exist', () => {
    const map = createInitialMastery(SAMPLE_QUESTIONS);
    const nextQ = selectNextQuestion(SAMPLE_QUESTIONS, map, 'q1');
    expect(nextQ.id).not.toBe('q1');
  });

  it('computes weighted masteryPct reaching 100 only when every question is mastered', () => {
    let map = createInitialMastery(SAMPLE_QUESTIONS);
    expect(computeMasteryStats(SAMPLE_QUESTIONS, map).masteryPct).toBe(0);

    for (const q of SAMPLE_QUESTIONS) {
      map = recordAnswer(map, q.id, true, 100).nextMap;
      map = recordAnswer(map, q.id, true, 200).nextMap;
    }
    const almost = computeMasteryStats(SAMPLE_QUESTIONS, map);
    expect(almost.isFullyMastered).toBe(false);
    expect(almost.masteryPct).toBe(70);

    for (const q of SAMPLE_QUESTIONS) {
      map = recordAnswer(map, q.id, true, 300).nextMap;
    }
    const done = computeMasteryStats(SAMPLE_QUESTIONS, map);
    expect(done.isFullyMastered).toBe(true);
    expect(done.masteryPct).toBe(100);
  });
});
