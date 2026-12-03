import { useState } from 'react';
import { BLOOKS, getBlookById } from '../assets/blooks';
import { soundEngine } from '../audio/soundEngine';
import { PlusIcon } from '../components/icons/BlooketIcons';
import { MathText } from '../components/MathText';
import { exportSetToJson } from '../engine/importers';
import type { Question, QuestionSet, QuestionType, TypingMatchMode } from '../types/study';

interface SetEditorViewProps {
  initialSet?: QuestionSet | null;
  onSave: (set: QuestionSet) => void;
  onCancel: () => void;
}

const COVER_COLORS = ['#0bc2cf', '#9a49aa', '#ffa31e', '#4bc22e', '#c43a35', '#3378ff'];

function makeBlankQuestion(type: QuestionType = 'mc'): Question {
  const id = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  if (type === 'typing') {
    return {
      id,
      type: 'typing',
      prompt: '',
      answers: [],
      correctAnswers: [''],
      typingMatchMode: 'exact',
    };
  }
  return {
    id,
    type: 'mc',
    prompt: '',
    answers: ['', '', '', ''],
    correctAnswers: [],
  };
}

export function SetEditorView({ initialSet, onSave, onCancel }: SetEditorViewProps) {
  const [title, setTitle] = useState(initialSet?.title ?? '');
  const [description, setDescription] = useState(initialSet?.description ?? '');
  const [coverBlookId, setCoverBlookId] = useState(initialSet?.coverBlookId ?? 'chick');
  const [coverColor, setCoverColor] = useState(initialSet?.coverColor ?? '#0bc2cf');
  const [questions, setQuestions] = useState<Question[]>(
    initialSet?.questions.length
      ? initialSet.questions.map((q) => ({
          ...q,
          answers: [...q.answers],
          correctAnswers: [...q.correctAnswers],
        }))
      : [makeBlankQuestion('mc')]
  );
  const [expandedExtras, setExpandedExtras] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const q of initialSet?.questions ?? []) {
      if (q.imageUrl || q.explanation) {
        init[q.id] = true;
      }
    }
    return init;
  });
  const [error, setError] = useState<string | null>(null);

  function updateQuestion(index: number, patch: Partial<Question>) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function moveQuestion(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function handleImageUpload(index: number, file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateQuestion(index, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  function handleExportJson() {
    if (!initialSet) return;
    soundEngine.playClick();
    const json = exportSetToJson({
      ...initialSet,
      title: title.trim() || initialSet.title,
      description: description.trim(),
      coverBlookId,
      coverColor,
      questions,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || initialSet.title).toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'study-set'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Give your set a title first!');
      return;
    }

    const cleanedQuestions: Question[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const prompt = q.prompt.trim();
      if (!prompt) {
        setError(`Question #${i + 1} needs question text.`);
        return;
      }

      if (q.type === 'mc') {
        const answers = q.answers.map((a) => a.trim()).filter(Boolean);
        if (answers.length < 2) {
          setError(`Question #${i + 1} needs at least 2 choices.`);
          return;
        }
        const correct = q.correctAnswers
          .map((a) => a.trim())
          .filter((a) => answers.includes(a));
        if (correct.length === 0) {
          setError(`Question #${i + 1} needs at least 1 right answer checked.`);
          return;
        }
        cleanedQuestions.push({
          ...q,
          prompt,
          answers,
          correctAnswers: Array.from(new Set(correct)),
          explanation: q.explanation?.trim() || undefined,
          imageUrl: q.imageUrl?.trim() || undefined,
        });
      } else {
        const accepted = q.correctAnswers.map((a) => a.trim()).filter(Boolean);
        if (accepted.length === 0) {
          setError(`Question #${i + 1} needs at least 1 accepted answer.`);
          return;
        }
        cleanedQuestions.push({
          ...q,
          prompt,
          answers: [],
          correctAnswers: accepted,
          typingMatchMode: q.typingMatchMode ?? 'exact',
          explanation: q.explanation?.trim() || undefined,
          imageUrl: q.imageUrl?.trim() || undefined,
        });
      }
    }

    const now = Date.now();
    const saved: QuestionSet = {
      id: initialSet?.id ?? `set_${now.toString(36)}`,
      title: title.trim(),
      description: description.trim(),
      coverBlookId,
      coverColor,
      createdAt: initialSet?.createdAt ?? now,
      updatedAt: now,
      isStarter: initialSet?.isStarter,
      questions: cleanedQuestions,
    };

    soundEngine.playLevelUp();
    onSave(saved);
  }

  const coverBlook = getBlookById(coverBlookId);

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f7', paddingBottom: '48px' }}>
      <header className="blk-topbar">
        <div className="blk-brand">
          <span className="blk-wordmark">open blook</span>
          <span className="blk-mode-pill">{initialSet ? 'EDIT SET' : 'NEW SET'}</span>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {initialSet ? (
            <button
              type="button"
              className="blk-btn blk-btn--sm blk-btn--neutral"
              onClick={handleExportJson}
            >
              Export JSON
            </button>
          ) : null}
          <button type="button" className="blk-btn blk-btn--neutral" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" form="set-editor-form" className="blk-btn blk-btn--green blk-btn--display">
            Save Set
          </button>
        </div>
      </header>

      <form
        id="set-editor-form"
        onSubmit={handleSave}
        style={{
          maxWidth: '900px',
          margin: '24px auto 0',
          padding: '0 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        {error ? (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '10px',
              background: 'var(--blk-red-incorrect)',
              color: '#ffffff',
              fontWeight: 800,
            }}
          >
            {error}
          </div>
        ) : null}

        {/* Set Metadata Card */}
        <section className="blk-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '14px',
                background: coverColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px',
              }}
            >
              <img src={coverBlook.imagePath} alt={coverBlook.name} width={60} height={60} />
            </div>

            <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={fieldLabelStyle}>
                Set Title
                <input
                  type="text"
                  className="blk-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Science Chapter 3"
                />
              </label>
              <label style={fieldLabelStyle}>
                Description (optional)
                <input
                  type="text"
                  className="blk-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this set about?"
                />
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{ ...fieldLabelStyle, flex: '1 1 200px' }}>
              Cover Blook
              <select
                className="blk-input"
                value={coverBlookId}
                onChange={(e) => setCoverBlookId(e.target.value)}
              >
                {BLOOKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <div style={fieldLabelStyle}>
              <span>Banner Color</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                {COVER_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => setCoverColor(hex)}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: hex,
                      border: coverColor === hex ? '3px solid #0f172a' : '2px solid #ffffff',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Questions List */}
        {questions.map((q, idx) => {
          const showExtras = Boolean(expandedExtras[q.id]);
          return (
            <section
              key={q.id}
              className="blk-card"
              style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <strong style={{ fontSize: '1.05rem' }}>Question #{idx + 1}</strong>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`blk-btn blk-btn--sm ${q.type === 'mc' ? 'blk-btn--cyan' : 'blk-btn--neutral'}`}
                    onClick={() =>
                      updateQuestion(idx, {
                        type: 'mc',
                        answers: q.answers.length >= 2 ? q.answers : ['', '', '', ''],
                        correctAnswers: q.correctAnswers,
                      })
                    }
                  >
                    Multiple Choice
                  </button>
                  <button
                    type="button"
                    className={`blk-btn blk-btn--sm ${q.type === 'typing' ? 'blk-btn--purple' : 'blk-btn--neutral'}`}
                    onClick={() =>
                      updateQuestion(idx, {
                        type: 'typing',
                        correctAnswers: q.correctAnswers.length ? q.correctAnswers : [''],
                        typingMatchMode: q.typingMatchMode ?? 'exact',
                      })
                    }
                  >
                    Type Answer
                  </button>
                  <button
                    type="button"
                    className="blk-btn blk-btn--sm blk-btn--neutral"
                    disabled={idx === 0}
                    onClick={() => moveQuestion(idx, -1)}
                    aria-label="Move question up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="blk-btn blk-btn--sm blk-btn--neutral"
                    disabled={idx === questions.length - 1}
                    onClick={() => moveQuestion(idx, 1)}
                    aria-label="Move question down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="blk-btn blk-btn--sm blk-btn--red"
                    disabled={questions.length <= 1}
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <label style={fieldLabelStyle}>
                Question
                <textarea
                  className="blk-input"
                  rows={2}
                  value={q.prompt}
                  onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                  placeholder="Type your question here... (Tip: use $x^2$ for math)"
                />
              </label>

              {q.prompt.includes('$') ? (
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'var(--blk-surface-muted)',
                    border: '1px dashed var(--blk-border)',
                    fontSize: '0.95rem',
                  }}
                >
                  <strong>Math Preview:</strong> <MathText text={q.prompt} />
                </div>
              ) : null}

              {q.type === 'mc' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                    Choices (check the right answer{q.correctAnswers.length > 1 ? 's' : ''}):
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {[0, 1, 2, 3].map((optIdx) => {
                      const val = q.answers[optIdx] ?? '';
                      const isChecked = val.trim().length > 0 && q.correctAnswers.includes(val);
                      return (
                        <div key={optIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={!val.trim()}
                            aria-label={`Mark choice ${optIdx + 1} right`}
                            onChange={(e) => {
                              const nextCorrect = e.target.checked
                                ? [...q.correctAnswers, val]
                                : q.correctAnswers.filter((a) => a !== val);
                              updateQuestion(idx, { correctAnswers: nextCorrect });
                            }}
                            style={{ width: '20px', height: '20px', accentColor: 'var(--blk-tile-green)' }}
                          />
                          <input
                            type="text"
                            className="blk-input"
                            value={val}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              const nextAnswers = [...q.answers];
                              while (nextAnswers.length < 4) nextAnswers.push('');
                              const oldVal = nextAnswers[optIdx];
                              nextAnswers[optIdx] = nextVal;
                              const nextCorrect =
                                oldVal.trim().length > 0
                                  ? q.correctAnswers
                                      .map((c) => (c === oldVal ? nextVal : c))
                                      .filter((c) => c.trim().length > 0)
                                  : q.correctAnswers;
                              updateQuestion(idx, {
                                answers: nextAnswers,
                                correctAnswers: nextCorrect,
                              });
                            }}
                            placeholder={`Choice ${optIdx + 1}${optIdx >= 2 ? ' (optional)' : ''}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <label style={fieldLabelStyle}>
                    Accepted Answers (separate multiple answers with commas)
                    <input
                      type="text"
                      className="blk-input"
                      value={q.correctAnswers.join(', ')}
                      onChange={(e) =>
                        updateQuestion(idx, {
                          correctAnswers: e.target.value.split(',').map((s) => s.trim()),
                        })
                      }
                      placeholder="e.g. H2O, water"
                    />
                  </label>
                  <label style={{ ...fieldLabelStyle, maxWidth: '280px' }}>
                    Grading Style
                    <select
                      className="blk-input"
                      value={q.typingMatchMode ?? 'exact'}
                      onChange={(e) =>
                        updateQuestion(idx, { typingMatchMode: e.target.value as TypingMatchMode })
                      }
                    >
                      <option value="exact">Exact match</option>
                      <option value="contains">Contains answer phrase</option>
                    </select>
                  </label>
                </div>
              )}

              <div>
                <button
                  type="button"
                  className="blk-btn blk-btn--sm blk-btn--neutral"
                  onClick={() =>
                    setExpandedExtras((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                  }
                >
                  {showExtras ? 'Hide Image / Hint' : '+ Image / Hint (optional)'}
                </button>
              </div>

              {showExtras ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    padding: '12px',
                    borderRadius: '10px',
                    background: 'var(--blk-surface-muted)',
                    border: '1px solid var(--blk-border)',
                  }}
                >
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <label style={{ ...fieldLabelStyle, flex: '1 1 240px' }}>
                      Image URL
                      <input
                        type="text"
                        className="blk-input"
                        value={q.imageUrl ?? ''}
                        onChange={(e) => updateQuestion(idx, { imageUrl: e.target.value })}
                        placeholder="https://... or upload a picture"
                      />
                    </label>
                    <label className="blk-btn blk-btn--sm blk-btn--neutral" style={{ cursor: 'pointer' }}>
                      Upload Picture
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImageUpload(idx, e.target.files?.[0])}
                      />
                    </label>
                    {q.imageUrl ? (
                      <button
                        type="button"
                        className="blk-btn blk-btn--sm blk-btn--red"
                        onClick={() => updateQuestion(idx, { imageUrl: '' })}
                      >
                        Remove Picture
                      </button>
                    ) : null}
                  </div>

                  <label style={fieldLabelStyle}>
                    Explanation / Hint (shown after answering)
                    <input
                      type="text"
                      className="blk-input"
                      value={q.explanation ?? ''}
                      onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                      placeholder="Short tip or why this answer is right..."
                    />
                  </label>
                </div>
              ) : null}
            </section>
          );
        })}

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="blk-btn blk-btn--cyan"
            onClick={() => {
              soundEngine.playClick();
              setQuestions((prev) => [...prev, makeBlankQuestion('mc')]);
            }}
          >
            <PlusIcon size={18} />
            Add Multiple Choice
          </button>
          <button
            type="button"
            className="blk-btn blk-btn--purple"
            onClick={() => {
              soundEngine.playClick();
              setQuestions((prev) => [...prev, makeBlankQuestion('typing')]);
            }}
          >
            <PlusIcon size={18} />
            Add Type Answer
          </button>
        </div>
      </form>
    </div>
  );
}

const fieldLabelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '5px',
  fontWeight: 800,
  fontSize: '0.9rem',
};
