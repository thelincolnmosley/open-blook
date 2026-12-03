import type { Question, QuestionSet, QuestionType } from '../types/study';

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function unescapeDelimiter(delim: string): string {
  return delim.replace(/\\t/g, '\t').replace(/\\n/g, '\n');
}

function buildMcFromPairs(pairs: Array<{ term: string; def: string }>): Question[] {
  const allDefs = Array.from(new Set(pairs.map((p) => p.def)));
  if (allDefs.length < 2) {
    return pairs.map((p) => ({
      id: makeId('q'),
      type: 'typing',
      prompt: p.term,
      answers: [],
      correctAnswers: [p.def],
      typingMatchMode: 'exact',
    }));
  }

  return pairs.map((p, index) => {
    const distractorPool = allDefs.filter((d) => d !== p.def);
    const distractors: string[] = [];
    for (let i = 0; i < distractorPool.length && distractors.length < 3; i++) {
      const candidate = distractorPool[(index + i) % distractorPool.length];
      if (!distractors.includes(candidate)) {
        distractors.push(candidate);
      }
    }
    const answers = [p.def, ...distractors];
    const shift = index % answers.length;
    const rotated = [...answers.slice(shift), ...answers.slice(0, shift)];

    return {
      id: makeId('q'),
      type: 'mc',
      prompt: p.term,
      answers: rotated,
      correctAnswers: [p.def],
    };
  });
}

function extractPairsWithDelimiter(
  rows: string[],
  tDelim: string
): Array<{ term: string; def: string }> {
  const pairs: Array<{ term: string; def: string }> = [];
  for (const row of rows) {
    const idx = row.indexOf(tDelim);
    if (idx === -1) continue;
    const term = row.slice(0, idx).trim();
    const def = row.slice(idx + tDelim.length).trim();
    if (term && def) {
      pairs.push({ term, def });
    }
  }
  return pairs;
}

export function parseQuizletText(
  rawText: string,
  termDelimiter = '\t',
  rowDelimiter = '\n',
  mode: QuestionType = 'mc'
): Question[] {
  const tDelim = unescapeDelimiter(termDelimiter) || '\t';
  const rDelim = unescapeDelimiter(rowDelimiter) || '\n';

  const rows = rawText
    .split(rDelim)
    .map((r) => r.trim())
    .filter((r) => r.length > 0);

  let pairs = extractPairsWithDelimiter(rows, tDelim);
  if (pairs.length === 0) {
    // Auto-detect common flashcard delimiters if default tab matched nothing
    for (const fallback of ['\t', ' - ', ',', ':']) {
      if (fallback === tDelim) continue;
      const attempt = extractPairsWithDelimiter(rows, fallback);
      if (attempt.length > 0) {
        pairs = attempt;
        break;
      }
    }
  }

  if (pairs.length === 0) return [];

  if (mode === 'typing') {
    return pairs.map((p) => ({
      id: makeId('q'),
      type: 'typing',
      prompt: p.term,
      answers: [],
      correctAnswers: [p.def],
      typingMatchMode: 'exact',
    }));
  }

  return buildMcFromPairs(pairs);
}

function parseDelimitedRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export function parseCsvTsv(rawText: string): Question[] {
  const firstLine = rawText.split(/\r?\n/)[0] ?? '';
  const delimiter = firstLine.includes('\t') ? '\t' : ',';
  const rows = parseDelimitedRows(rawText.trim(), delimiter);
  if (rows.length === 0) return [];

  const headerLower = rows[0].map((c) => c.toLowerCase());
  const isOfficialTemplate =
    headerLower.some((c) => c.includes('question #') || c.includes('question text')) &&
    headerLower.some((c) => c.includes('answer 1'));

  const hasHeader =
    isOfficialTemplate ||
    headerLower[0]?.includes('question') ||
    (headerLower[0] === 'term' && headerLower[1]?.includes('def'));

  const startIdx = hasHeader ? 1 : 0;

  // Detect 2-column spreadsheet (Term, Definition) across data rows
  const dataRows = rows.slice(startIdx);
  if (
    !isOfficialTemplate &&
    dataRows.length > 0 &&
    dataRows.every((r) => r.length === 2 && r[0] && r[1])
  ) {
    return buildMcFromPairs(
      dataRows.map((r) => ({ term: r[0].trim(), def: r[1].trim() }))
    );
  }

  const questions: Question[] = [];
  for (let i = startIdx; i < rows.length; i++) {
    const cols = rows[i];

    // Official 8-column Blooket CSV template:
    // [0: Question #, 1: Question Text, 2..5: Answer 1..4, 6: Time Limit, 7: Correct Answer(s), 8?: Type]
    const prompt = isOfficialTemplate ? cols[1]?.trim() : cols[0]?.trim();
    if (!prompt) continue;

    if (isOfficialTemplate) {
      const answerOptions = cols.slice(2, 6).filter((a) => a && a.length > 0);
      const correctSpec = (cols[7] ?? '').trim();
      const rawType = (cols[8] ?? '').trim().toLowerCase();

      if (rawType === 'typing') {
        const accepted = correctSpec
          ? correctSpec.split('|').map((s) => s.trim()).filter(Boolean)
          : answerOptions;
        if (accepted.length === 0) continue;
        questions.push({
          id: makeId('q'),
          type: 'typing',
          prompt,
          answers: [],
          correctAnswers: accepted,
          typingMatchMode: 'exact',
        });
        continue;
      }

      if (answerOptions.length < 2) continue;
      const correctAnswers = resolveCorrectOptions(answerOptions, correctSpec);
      questions.push({
        id: makeId('q'),
        type: 'mc',
        prompt,
        answers: answerOptions,
        correctAnswers,
      });
      continue;
    }

    // Standard 7-column CSV: Question, A1, A2, A3, A4, Correct, Type
    const answerOptions = cols.slice(1, 5).filter((a) => a && a.length > 0);
    const lastCol = (cols[cols.length - 1] ?? '').trim().toLowerCase();
    const rawType = (cols[6] ?? (lastCol === 'typing' ? 'typing' : '')).trim().toLowerCase();
    const correctSpec = (
      rawType === 'typing' && cols.length === 6 ? cols[4] ?? '' : cols[5] ?? ''
    ).trim();
    const qType: QuestionType = rawType === 'typing' ? 'typing' : 'mc';

    if (qType === 'typing') {
      const accepted = correctSpec
        ? correctSpec.split('|').map((s) => s.trim()).filter(Boolean)
        : answerOptions;
      if (accepted.length === 0) continue;
      questions.push({
        id: makeId('q'),
        type: 'typing',
        prompt,
        answers: [],
        correctAnswers: accepted,
        typingMatchMode: 'exact',
      });
      continue;
    }

    if (answerOptions.length < 2) continue;
    const correctAnswers = resolveCorrectOptions(answerOptions, correctSpec);

    questions.push({
      id: makeId('q'),
      type: 'mc',
      prompt,
      answers: answerOptions,
      correctAnswers,
    });
  }

  return questions;
}

function resolveCorrectOptions(answerOptions: string[], correctSpec: string): string[] {
  const correctAnswers: string[] = [];
  if (correctSpec) {
    const tokens = correctSpec.split(/[|,;]/).map((s) => s.trim()).filter(Boolean);
    for (const tok of tokens) {
      const num = Number(tok);
      if (Number.isInteger(num) && num >= 1 && num <= answerOptions.length) {
        correctAnswers.push(answerOptions[num - 1]);
      } else if (answerOptions.includes(tok)) {
        correctAnswers.push(tok);
      }
    }
  }
  if (correctAnswers.length === 0) {
    correctAnswers.push(answerOptions[0]);
  }
  return Array.from(new Set(correctAnswers));
}

function extractImageUrl(rawImage: unknown): string | undefined {
  if (typeof rawImage === 'string' && rawImage.trim()) {
    return rawImage.trim();
  }
  if (rawImage && typeof rawImage === 'object') {
    const url = (rawImage as Record<string, unknown>).url;
    if (typeof url === 'string' && url.trim()) {
      return url.trim();
    }
  }
  return undefined;
}

function extractJsonCandidate(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Could not find valid JSON in the pasted text.');
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    // Fall through to code-fence and outermost-block extraction
  }

  for (const match of trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
    const candidate = match[1]?.trim();
    if (!candidate) continue;
    try {
      return JSON.parse(candidate);
    } catch {
      // Try next code fence
    }
  }

  const firstObj = trimmed.indexOf('{');
  const firstArr = trimmed.indexOf('[');
  const candidates: Array<{ openIdx: number; closeChar: string }> = [];

  if (firstObj !== -1) {
    candidates.push({ openIdx: firstObj, closeChar: '}' });
  }
  if (firstArr !== -1) {
    candidates.push({ openIdx: firstArr, closeChar: ']' });
  }
  candidates.sort((a, b) => a.openIdx - b.openIdx);

  for (const { openIdx, closeChar } of candidates) {
    const closeIdx = trimmed.lastIndexOf(closeChar);
    if (closeIdx > openIdx) {
      try {
        return JSON.parse(trimmed.slice(openIdx, closeIdx + 1));
      } catch {
        // Try next delimiter candidate
      }
    }
  }

  return JSON.parse(trimmed);
}

export function parseJsonSet(rawText: string): Partial<QuestionSet> & { questions: Question[] } {
  const parsed = extractJsonCandidate(rawText);
  const isArrayRoot = Array.isArray(parsed);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON must be an object or array of questions.');
  }

  const rootObj = isArrayRoot ? null : (parsed as Record<string, unknown>);
  const rawQuestions = isArrayRoot
    ? parsed
    : Array.isArray(rootObj?.questions)
      ? rootObj.questions
      : [];

  const questions: Question[] = [];
  const simplePairs: Array<{ term: string; def: string }> = [];

  for (const item of rawQuestions) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;

    // Support simple { term, definition } or { prompt, answer } arrays
    if (
      typeof rec.term === 'string' &&
      typeof rec.definition === 'string' &&
      !Array.isArray(rec.answers)
    ) {
      simplePairs.push({ term: rec.term.trim(), def: rec.definition.trim() });
      continue;
    }

    const prompt = String(rec.prompt ?? rec.question ?? rec.text ?? '').trim();
    if (!prompt) continue;

    const rawType = String(rec.type ?? rec.qType ?? 'mc').toLowerCase();
    const type: QuestionType = rawType === 'typing' ? 'typing' : 'mc';

    const answers = Array.isArray(rec.answers)
      ? rec.answers.map((a) => String(a).trim()).filter(Boolean).slice(0, 4)
      : [];
    const correctAnswers = Array.isArray(rec.correctAnswers)
      ? rec.correctAnswers.map((a) => String(a).trim()).filter(Boolean)
      : typeof rec.answer === 'string' && rec.answer.trim()
        ? [rec.answer.trim()]
        : [];

    if (type === 'mc' && answers.length < 2) {
      if (correctAnswers.length > 0) {
        questions.push({
          id: typeof rec.id === 'string' && rec.id ? rec.id : makeId('q'),
          type: 'typing',
          prompt,
          imageUrl: extractImageUrl(rec.imageUrl ?? rec.image),
          answers: [],
          correctAnswers,
          typingMatchMode: 'exact',
          explanation: typeof rec.explanation === 'string' ? rec.explanation : undefined,
        });
      }
      continue;
    }
    if (type === 'typing' && correctAnswers.length === 0 && answers.length === 0) continue;

    const resolvedCorrect =
      correctAnswers.length > 0
        ? correctAnswers
        : answers.length > 0
          ? [answers[0]]
          : [];

    questions.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : makeId('q'),
      type,
      prompt,
      imageUrl: extractImageUrl(rec.imageUrl ?? rec.image),
      answers: type === 'mc' ? answers : [],
      correctAnswers: resolvedCorrect,
      typingMatchMode: rec.typingMatchMode === 'contains' ? 'contains' : 'exact',
      explanation: typeof rec.explanation === 'string' ? rec.explanation : undefined,
    });
  }

  if (simplePairs.length > 0) {
    questions.push(...buildMcFromPairs(simplePairs));
  }

  if (questions.length === 0) {
    throw new Error('No valid questions found in JSON.');
  }

  return {
    title: typeof rootObj?.title === 'string' ? rootObj.title.trim() : 'Imported Set',
    description:
      typeof rootObj?.description === 'string'
        ? rootObj.description.trim()
        : typeof rootObj?.desc === 'string'
          ? rootObj.desc.trim()
          : '',
    coverBlookId:
      typeof rootObj?.coverBlookId === 'string' ? rootObj.coverBlookId : 'owl',
    coverColor:
      typeof rootObj?.coverColor === 'string' ? rootObj.coverColor : '#0bc2cf',
    questions,
  };
}

export function exportSetToJson(set: QuestionSet): string {
  return JSON.stringify(set, null, 2);
}
