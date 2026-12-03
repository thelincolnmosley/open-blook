import { describe, expect, it } from 'vitest';
import {
  exportSetToJson,
  parseCsvTsv,
  parseJsonSet,
  parseQuizletText,
} from '../importers';
import type { QuestionSet } from '../../types/study';

describe('Set Importers & Exporters', () => {
  it('parses Quizlet paste in MC mode with auto-generated distractors, auto-delimiters, and Typing fallback', () => {
    const text = [
      'Mitochondria\tPowerhouse of the cell',
      'Ribosome\tSynthesizes proteins',
      'Nucleus\tStores genetic DNA',
      'Lysosome\tDigests cellular waste',
    ].join('\n');

    const mc = parseQuizletText(text, '\\t', '\\n', 'mc');
    expect(mc).toHaveLength(4);
    expect(mc[0].type).toBe('mc');
    expect(mc[0].answers).toHaveLength(4);
    expect(mc[0].answers).toContain('Powerhouse of the cell');
    expect(mc[0].correctAnswers).toEqual(['Powerhouse of the cell']);

    // Auto-detect dash delimiter when default tab isn't present
    const dashed = parseQuizletText('Hola - Hello\nAdiós - Goodbye', '\\t', '\\n', 'mc');
    expect(dashed).toHaveLength(2);
    expect(dashed[0].answers).toContain('Hello');

    // Single pair falls back safely to typing in MC mode
    const single = parseQuizletText('Water\tH2O', '\\t', '\\n', 'mc');
    expect(single).toHaveLength(1);
    expect(single[0].type).toBe('typing');

    const typing = parseQuizletText(text, '\\t', '\\n', 'typing');
    expect(typing).toHaveLength(4);
    expect(typing[1].type).toBe('typing');
    expect(typing[1].correctAnswers).toEqual(['Synthesizes proteins']);
  });

  it('parses 7-column CSV, 8-column official Blooket CSV template, and 2-column Sheets CSV', () => {
    const csv = [
      'Question,Answer 1,Answer 2,Answer 3,Answer 4,Correct Answer,Type',
      '"Capital of Italy, Europe",Rome,Milan,Venice,Naples,1,mc',
      '"H2O chemical name",,,,water|dihydrogen monoxide,typing',
    ].join('\n');

    const qs = parseCsvTsv(csv);
    expect(qs).toHaveLength(2);
    expect(qs[0].prompt).toBe('Capital of Italy, Europe');
    expect(qs[0].correctAnswers).toEqual(['Rome']);
    expect(qs[1].type).toBe('typing');
    expect(qs[1].correctAnswers).toEqual(['water', 'dihydrogen monoxide']);

    // Official Blooket 8-column CSV template
    const official = [
      'Question #,Question Text,Answer 1,Answer 2,Answer 3,Answer 4,Time Limit (sec),Correct Answer(s)',
      '1,"Pick primes",2,3,4,6,20,"1,2"',
    ].join('\n');
    const officialQs = parseCsvTsv(official);
    expect(officialQs).toHaveLength(1);
    expect(officialQs[0].prompt).toBe('Pick primes');
    expect(officialQs[0].correctAnswers).toEqual(['2', '3']);

    // 2-column CSV auto-generates MC
    const twoCol = ['Term,Definition', 'Dog,Perro', 'Cat,Gato', 'Bird,Pájaro'].join('\n');
    const twoColQs = parseCsvTsv(twoCol);
    expect(twoColQs).toHaveLength(3);
    expect(twoColQs[0].type).toBe('mc');
    expect(twoColQs[0].answers).toHaveLength(3);
  });

  it('round-trips sets and imports Blooket API JSON and bare question arrays', () => {
    const sample: QuestionSet = {
      id: 'test_set',
      title: 'Test Roundtrip',
      description: 'Desc',
      coverBlookId: 'chick',
      coverColor: '#0bc2cf',
      createdAt: 1,
      updatedAt: 2,
      questions: [
        {
          id: 'q1',
          type: 'mc',
          prompt: '2+2?',
          answers: ['3', '4', '5', '6'],
          correctAnswers: ['4'],
        },
      ],
    };

    const json = exportSetToJson(sample);
    const imported = parseJsonSet(json);
    expect(imported.title).toBe('Test Roundtrip');
    expect(imported.questions).toHaveLength(1);
    expect(imported.questions[0].correctAnswers).toEqual(['4']);

    // Real Blooket JSON shape with { desc, question, qType, image: { url } }
    const blooketRaw = JSON.stringify({
      title: 'API Set',
      desc: 'From Blooket',
      questions: [
        {
          question: 'Capital of France?',
          answers: ['Paris', 'Lyon'],
          correctAnswers: ['Paris'],
          qType: 'mc',
          image: { url: 'https://example.com/france.png' },
        },
      ],
    });
    const parsedBlooket = parseJsonSet(blooketRaw);
    expect(parsedBlooket.title).toBe('API Set');
    expect(parsedBlooket.description).toBe('From Blooket');
    expect(parsedBlooket.questions[0].imageUrl).toBe('https://example.com/france.png');

    // Bare array of { term, definition }
    const bareArr = JSON.stringify([
      { term: 'Sun', definition: 'Star' },
      { term: 'Earth', definition: 'Planet' },
    ]);
    const parsedArr = parseJsonSet(bareArr);
    expect(parsedArr.questions).toHaveLength(2);
    expect(parsedArr.questions[0].type).toBe('mc');
  });

  it('extracts JSON from markdown code fences and surrounding conversational text', () => {
    const payload = {
      title: 'Cell Biology',
      description: 'Key organelles and processes',
      questions: [
        {
          type: 'mc',
          prompt: 'Which organelle produces ATP?',
          answers: ['Mitochondria', 'Golgi apparatus', 'Lysosome', 'Ribosome'],
          correctAnswers: ['Mitochondria'],
          explanation: 'Mitochondria generate ATP via cellular respiration.',
        },
        {
          type: 'typing',
          prompt: 'What process divides a cell nucleus into two identical nuclei?',
          correctAnswers: ['mitosis'],
          typingMatchMode: 'exact',
          explanation: 'Mitosis produces two genetically identical daughter nuclei.',
        },
      ],
    };
    const jsonString = JSON.stringify(payload, null, 2);

    // 1. JSON inside ```json ... ``` code fences
    const fenced = `\`\`\`json\n${jsonString}\n\`\`\``;
    const fromFenced = parseJsonSet(fenced);
    expect(fromFenced.title).toBe('Cell Biology');
    expect(fromFenced.questions).toHaveLength(2);
    expect(fromFenced.questions[0].explanation).toBe(
      'Mitochondria generate ATP via cellular respiration.'
    );

    // 2. JSON inside code fences surrounded by conversational intro/outro text
    const fencedWithProse = `Here is your study set:\n\`\`\`json\n${jsonString}\n\`\`\`\nGood luck studying!`;
    const fromFencedProse = parseJsonSet(fencedWithProse);
    expect(fromFencedProse.title).toBe('Cell Biology');
    expect(fromFencedProse.questions).toHaveLength(2);
    expect(fromFencedProse.questions[1].type).toBe('typing');
    expect(fromFencedProse.questions[1].correctAnswers).toEqual(['mitosis']);

    // 3. Unfenced JSON surrounded by conversational text
    const unfencedWithProse = `Sure! Copy the set below:\n${jsonString}\nLet me know if you want more questions.`;
    const fromUnfencedProse = parseJsonSet(unfencedWithProse);
    expect(fromUnfencedProse.title).toBe('Cell Biology');
    expect(fromUnfencedProse.questions).toHaveLength(2);
    expect(fromUnfencedProse.questions[0].type).toBe('mc');
    expect(fromUnfencedProse.questions[1].explanation).toBe(
      'Mitosis produces two genetically identical daughter nuclei.'
    );

    // 4. Prose containing square brackets before a JSON object
    const bracketProse = `[Note] Copy this into Open Blook:\n${jsonString}`;
    const fromBracketProse = parseJsonSet(bracketProse);
    expect(fromBracketProse.title).toBe('Cell Biology');
    expect(fromBracketProse.questions).toHaveLength(2);
  });
});
