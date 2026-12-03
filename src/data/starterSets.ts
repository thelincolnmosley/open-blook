import type { QuestionSet } from '../types/study';

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

const JAPAN_FLAG = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120">
  <rect width="180" height="120" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
  <circle cx="90" cy="60" r="34" fill="#bc002d"/>
</svg>`);

const NOW = 1796265000000;

export const LEGACY_STARTER_IDS = [
  'starter_world_capitals',
  'starter_math_essentials',
  'starter_spanish_typing',
  'starter_ap_biology',
];

export const STARTER_SETS: QuestionSet[] = [
  {
    id: 'starter_quick_tour',
    title: 'Quick Tour: Try Open Blook!',
    description: 'A quick mix of trivia, flags, math, and typing to try out Study Mode.',
    coverBlookId: 'chick',
    coverColor: '#0bc2cf',
    createdAt: NOW,
    updatedAt: NOW,
    isStarter: true,
    questions: [
      {
        id: 'tour_1',
        type: 'mc',
        prompt: 'What is the capital of Japan?',
        imageUrl: JAPAN_FLAG,
        answers: ['Tokyo', 'Kyoto', 'Osaka', 'Sapporo'],
        correctAnswers: ['Tokyo'],
        explanation: 'Tokyo has been Japan’s capital since 1868!',
      },
      {
        id: 'tour_2',
        type: 'mc',
        prompt: 'Which planet is known as the Red Planet?',
        answers: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
        correctAnswers: ['Mars'],
        explanation: 'Iron oxide (rust) on Mars’s surface gives it its reddish color.',
      },
      {
        id: 'tour_3',
        type: 'mc',
        prompt: 'Solve for $x$: $2x + 4 = 12$',
        answers: ['$x = 2$', '$x = 4$', '$x = 6$', '$x = 8$'],
        correctAnswers: ['$x = 4$'],
        explanation: 'Subtract 4 to get $2x = 8$, then divide by 2.',
      },
      {
        id: 'tour_4',
        type: 'typing',
        prompt: 'Type the chemical symbol for Water:',
        answers: [],
        correctAnswers: ['H2O', 'h2o'],
        typingMatchMode: 'exact',
        explanation: 'Water has 2 hydrogen atoms and 1 oxygen atom ($H_2O$).',
      },
      {
        id: 'tour_5',
        type: 'mc',
        prompt: 'Pick ALL prime numbers:',
        answers: ['2', '3', '4', '7'],
        correctAnswers: ['2', '3', '7'],
        explanation: '2, 3, and 7 are only divisible by 1 and themselves (4 = 2 × 2).',
      },
      {
        id: 'tour_6',
        type: 'mc',
        prompt: 'Which ocean is the largest on Earth?',
        answers: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
        correctAnswers: ['Pacific Ocean'],
      },
    ],
  },
];
