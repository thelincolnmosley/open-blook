import { useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { UploadIcon } from './icons/BlooketIcons';
import { parseCsvTsv, parseJsonSet, parseQuizletText } from '../engine/importers';
import type { QuestionSet, QuestionType } from '../types/study';
import { ModalDialog } from './ModalDialog';

interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImportSet: (newSet: QuestionSet) => void;
}

type ImportTab = 'quizlet' | 'csv' | 'json';

export function ImportDialog({ open, onClose, onImportSet }: ImportDialogProps) {
  const [tab, setTab] = useState<ImportTab>('quizlet');
  const [title, setTitle] = useState('My Imported Set');
  const [rawText, setRawText] = useState('');
  const [termDelim, setTermDelim] = useState('\\t');
  const [rowDelim, setRowDelim] = useState('\\n');
  const [quizletMode, setQuizletMode] = useState<QuestionType>('mc');
  const [error, setError] = useState<string | null>(null);

  const previewResult = useMemo(() => {
    if (!rawText.trim()) return { count: 0, error: null as string | null };
    try {
      if (tab === 'quizlet') {
        const qs = parseQuizletText(rawText, termDelim, rowDelim, quizletMode);
        return { count: qs.length, error: null };
      }
      if (tab === 'csv') {
        const qs = parseCsvTsv(rawText);
        return { count: qs.length, error: null };
      }
      const parsed = parseJsonSet(rawText);
      return { count: parsed.questions.length, error: null };
    } catch (err) {
      return { count: 0, error: err instanceof Error ? err.message : 'Invalid format' };
    }
  }, [rawText, tab, termDelim, rowDelim, quizletMode]);

  function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const content = reader.result;
      const lower = file.name.toLowerCase();
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (baseTitle) setTitle(baseTitle);

      if (lower.endsWith('.json') || content.trim().startsWith('{') || content.trim().startsWith('[')) {
        setTab('json');
      } else if (lower.endsWith('.csv') || lower.endsWith('.tsv')) {
        setTab('csv');
      } else {
        setTab('quizlet');
      }
      setRawText(content);
    };
    reader.readAsText(file);
  }

  function handleImport() {
    setError(null);
    try {
      const now = Date.now();
      let setToSave: QuestionSet;

      if (tab === 'quizlet') {
        const questions = parseQuizletText(rawText, termDelim, rowDelim, quizletMode);
        if (questions.length === 0) {
          setError('No Term / Definition pairs found. Try Tab, Dash (-), or Comma.');
          return;
        }
        setToSave = {
          id: `set_${now.toString(36)}`,
          title: title.trim() || 'Quizlet Set',
          description: `Imported ${questions.length} flashcards.`,
          coverBlookId: 'owl',
          coverColor: '#0bc2cf',
          createdAt: now,
          updatedAt: now,
          questions,
        };
      } else if (tab === 'csv') {
        const questions = parseCsvTsv(rawText);
        if (questions.length === 0) {
          setError('No rows found. Supports 2-column Term/Def, 7-column, or official Blooket CSV.');
          return;
        }
        setToSave = {
          id: `set_${now.toString(36)}`,
          title: title.trim() || 'Spreadsheet Set',
          description: `Imported ${questions.length} questions.`,
          coverBlookId: 'frog',
          coverColor: '#4bc22e',
          createdAt: now,
          updatedAt: now,
          questions,
        };
      } else {
        const parsed = parseJsonSet(rawText);
        setToSave = {
          id: `set_${now.toString(36)}`,
          title:
            parsed.title && parsed.title !== 'Imported Set'
              ? parsed.title
              : title.trim() || 'Imported Set',
          description: parsed.description || '',
          coverBlookId: parsed.coverBlookId || 'astronaut',
          coverColor: parsed.coverColor || '#9a49aa',
          createdAt: now,
          updatedAt: now,
          questions: parsed.questions,
        };
      }

      soundEngine.playLevelUp();
      onImportSet(setToSave);
      setRawText('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import this set.');
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Import Set"
      wide
      footer={
        <>
          <span style={{ marginRight: 'auto', fontWeight: 800, color: 'var(--blk-text-muted)' }}>
            {previewResult.count > 0
              ? `Ready: ${previewResult.count} question${previewResult.count === 1 ? '' : 's'}`
              : previewResult.error ?? 'Paste cards or upload a file to preview'}
          </span>
          <button type="button" className="blk-btn blk-btn--neutral" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="blk-btn blk-btn--green"
            disabled={previewResult.count === 0}
            onClick={handleImport}
          >
            Create Set ({previewResult.count})
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(
            [
              ['quizlet', 'From Quizlet'],
              ['csv', 'CSV / Sheets'],
              ['json', 'JSON'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`blk-btn blk-btn--sm ${tab === key ? 'blk-btn--cyan' : 'blk-btn--neutral'}`}
              onClick={() => {
                setTab(key);
                setError(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="blk-btn blk-btn--sm blk-btn--purple" style={{ cursor: 'pointer' }}>
          <UploadIcon size={16} />
          Upload File
          <input
            type="file"
            accept=".csv,.tsv,.txt,.json,text/csv,application/json,text/plain"
            style={{ display: 'none' }}
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
        </label>
      </div>

      {tab !== 'json' ? (
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontWeight: 800 }}>
          Set Title
          <input
            type="text"
            className="blk-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Spanish Unit 2"
          />
        </label>
      ) : null}

      {tab === 'quizlet' ? (
        <>
          <label style={labelColStyle}>
            Question Style
            <select
              className="blk-input"
              value={quizletMode}
              onChange={(e) => setQuizletMode(e.target.value as QuestionType)}
            >
              <option value="mc">Multiple Choice (auto-picks wrong options)</option>
              <option value="typing">Type Answer</option>
            </select>
          </label>

          <details style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--blk-text-muted)' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 800 }}>
              Custom delimiters (optional)
            </summary>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '10px',
                marginTop: '10px',
              }}
            >
              <label style={labelColStyle}>
                Between Term &amp; Def
                <input
                  type="text"
                  className="blk-input"
                  value={termDelim}
                  onChange={(e) => setTermDelim(e.target.value)}
                />
              </label>
              <label style={labelColStyle}>
                Between Cards
                <input
                  type="text"
                  className="blk-input"
                  value={rowDelim}
                  onChange={(e) => setRowDelim(e.target.value)}
                />
              </label>
            </div>
          </details>
        </>
      ) : null}

      <label style={labelColStyle}>
        {tab === 'quizlet'
          ? 'Paste your Quizlet export or flashcard list (Term + Tab / Dash / Comma + Def)'
          : tab === 'csv'
            ? 'Paste CSV / spreadsheet rows (2-column, 7-column, or official Blooket CSV)'
            : 'Paste Open Blook / Blooket JSON'}
        <textarea
          className="blk-input"
          rows={7}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={
            tab === 'quizlet'
              ? 'Photosynthesis\tHow plants turn sunlight into food\nMitosis\tCell division making two identical cells'
              : tab === 'csv'
                ? 'Question,Answer 1,Answer 2,Answer 3,Answer 4,Correct,Type\n"Capital of Italy",Rome,Milan,Venice,Naples,1,mc'
                : '{"title": "My Set", "questions": [{"prompt": "2+2?", "answers": ["3","4"], "correctAnswers": ["4"]}]}'
          }
          style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
        />
      </label>

      {error ? (
        <div style={{ color: 'var(--blk-red-incorrect)', fontWeight: 800 }}>{error}</div>
      ) : null}
    </ModalDialog>
  );
}

const labelColStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontWeight: 800,
  fontSize: '0.9rem',
};
