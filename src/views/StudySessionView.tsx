import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getBlookById } from '../assets/blooks';
import { soundEngine, speakText, stopSpeaking } from '../audio/soundEngine';
import {
  CheckeredFlagIcon,
  FlameIcon,
  GearIcon,
  MasteryLeafIcon,
  SolidCheckIcon,
  SolidTimesIcon,
  SpeakerIcon,
} from '../components/icons/BlooketIcons';
import { MasteryDrawer } from '../components/MasteryDrawer';
import { MathText } from '../components/MathText';
import { ModalDialog } from '../components/ModalDialog';
import { calculateRewards, gradeMultipleChoice, gradeTypingAnswer } from '../engine/grading';
import {
  computeMasteryStats,
  defaultQuestionMastery,
  recordAnswer,
  selectNextQuestion,
  TIER_LABELS,
} from '../engine/mastery';
import type {
  MasteryTier,
  Question,
  QuestionSet,
  SessionQuestionOutcome,
  SessionResult,
  SetMasteryMap,
  StudySettings,
} from '../types/study';

interface StudySessionViewProps {
  set: QuestionSet;
  initialMastery: SetMasteryMap;
  equippedBlookId: string;
  settings: StudySettings;
  onlyQuestionIds?: Set<string> | null;
  onMasteryChange: (setId: string, nextMap: SetMasteryMap) => void;
  onOpenSettings: () => void;
  onFinishSession: (result: SessionResult) => void;
}

interface FeedbackState {
  question: Question;
  isCorrect: boolean;
  chosenAnswers: string[];
  userDisplay: string;
  tierBefore: MasteryTier;
  tierAfter: MasteryTier;
  overridden?: boolean;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function StudySessionView({
  set,
  initialMastery,
  equippedBlookId,
  settings,
  onlyQuestionIds,
  onMasteryChange,
  onOpenSettings,
  onFinishSession,
}: StudySessionViewProps) {
  const [masteryMap, setMasteryMap] = useState<SetMasteryMap>(initialMastery);
  const [currentQuestion, setCurrentQuestion] = useState<Question>(() =>
    selectNextQuestion(set.questions, initialMastery, null, onlyQuestionIds)
  );
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const [typedInput, setTypedInput] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [masteryDrawerOpen, setMasteryDrawerOpen] = useState(false);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [celebrateBannerDismissed, setCelebrateBannerDismissed] = useState(false);

  const [startedAt] = useState(() => Date.now());
  const [startingMasteryPct] = useState(
    () => computeMasteryStats(set.questions, initialMastery).masteryPct
  );
  const [startingMasteredCount] = useState(
    () => computeMasteryStats(set.questions, initialMastery).counts.mastered
  );
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const outcomesRef = useRef<Record<string, SessionQuestionOutcome>>({});
  const typingInputRef = useRef<HTMLInputElement>(null);
  const feedbackOpenedAtRef = useRef(0);

  const blook = getBlookById(equippedBlookId);
  const stats = useMemo(
    () => computeMasteryStats(set.questions, masteryMap),
    [set.questions, masteryMap]
  );

  const displayedAnswers = useMemo(() => {
    if (currentQuestion.type !== 'mc') return [];
    return settings.randomizeAnswers
      ? shuffleArray(currentQuestion.answers)
      : currentQuestion.answers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion.id, turnIndex, settings.randomizeAnswers]);

  const isMultiSelect =
    currentQuestion.type === 'mc' && currentQuestion.correctAnswers.length > 1;

  useEffect(() => {
    if (!feedback && settings.autoReadAloud) {
      speakText(currentQuestion.prompt, settings.speechRate);
    }
    return () => {
      stopSpeaking();
    };
  }, [
    currentQuestion.id,
    turnIndex,
    feedback,
    settings.autoReadAloud,
    settings.speechRate,
    currentQuestion.prompt,
  ]);

  useEffect(() => {
    if (!feedback && currentQuestion.type === 'typing') {
      typingInputRef.current?.focus();
    }
  }, [feedback, currentQuestion.id, currentQuestion.type, turnIndex]);

  const commitAnswer = useCallback(
    (isCorrect: boolean, chosenAnswers: string[], userDisplay: string) => {
      const result = recordAnswer(masteryMap, currentQuestion.id, isCorrect);
      setMasteryMap(result.nextMap);
      onMasteryChange(set.id, result.nextMap);

      const nextTotal = totalAnswered + 1;
      const nextCorrect = correctCount + (isCorrect ? 1 : 0);
      const nextStreak = isCorrect ? streak + 1 : 0;
      const nextBest = Math.max(bestStreak, nextStreak);

      setTotalAnswered(nextTotal);
      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);

      const prevOutcome = outcomesRef.current[currentQuestion.id];
      outcomesRef.current[currentQuestion.id] = {
        questionId: currentQuestion.id,
        prompt: currentQuestion.prompt,
        correct: (prevOutcome?.correct ?? 0) + (isCorrect ? 1 : 0),
        incorrect: (prevOutcome?.incorrect ?? 0) + (isCorrect ? 0 : 1),
        tierBefore: prevOutcome?.tierBefore ?? result.tierBefore,
        tierAfter: result.tierAfter,
      };

      soundEngine.unlock();
      if (isCorrect) {
        if (result.leveledUp && result.tierAfter === 'mastered') {
          soundEngine.playLevelUp();
        } else {
          soundEngine.playCorrect(nextStreak);
        }
      } else {
        soundEngine.playIncorrect();
      }

      feedbackOpenedAtRef.current = performance.now();
      setFeedback({
        question: currentQuestion,
        isCorrect,
        chosenAnswers,
        userDisplay,
        tierBefore: result.tierBefore,
        tierAfter: result.tierAfter,
      });
    },
    [
      masteryMap,
      currentQuestion,
      onMasteryChange,
      set.id,
      totalAnswered,
      correctCount,
      streak,
      bestStreak,
    ]
  );

  const handleSelectTile = useCallback(
    (answer: string) => {
      if (feedback) return;
      if (isMultiSelect) {
        soundEngine.playClick();
        setSelectedAnswers((prev) =>
          prev.includes(answer) ? prev.filter((a) => a !== answer) : [...prev, answer]
        );
        return;
      }
      const isCorrect = gradeMultipleChoice([answer], currentQuestion);
      commitAnswer(isCorrect, [answer], answer);
    },
    [feedback, isMultiSelect, currentQuestion, commitAnswer]
  );

  const handleSubmitMulti = useCallback(() => {
    if (feedback || selectedAnswers.length === 0) return;
    const isCorrect = gradeMultipleChoice(selectedAnswers, currentQuestion);
    commitAnswer(isCorrect, selectedAnswers, selectedAnswers.join(', '));
  }, [feedback, selectedAnswers, currentQuestion, commitAnswer]);

  const handleSubmitTyping = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (feedback || !typedInput.trim()) return;
      const isCorrect = gradeTypingAnswer(typedInput, currentQuestion);
      commitAnswer(isCorrect, [], typedInput.trim());
    },
    [feedback, typedInput, currentQuestion, commitAnswer]
  );

  const handleOverrideCorrect = useCallback(() => {
    if (!feedback || feedback.isCorrect || feedback.overridden) return;
    const prevEntry =
      masteryMap[feedback.question.id] ?? defaultQuestionMastery(feedback.question.id);
    const repairedMap: SetMasteryMap = {
      ...masteryMap,
      [feedback.question.id]: {
        ...prevEntry,
        tier: feedback.tierBefore,
        incorrectCount: Math.max(0, prevEntry.incorrectCount - 1),
      },
    };
    const next = recordAnswer(repairedMap, feedback.question.id, true);
    setMasteryMap(next.nextMap);
    onMasteryChange(set.id, next.nextMap);

    setCorrectCount((c) => c + 1);
    setStreak((s) => {
      const updated = s + 1;
      setBestStreak((b) => Math.max(b, updated));
      return updated;
    });

    const outcome = outcomesRef.current[feedback.question.id];
    if (outcome) {
      outcome.incorrect = Math.max(0, outcome.incorrect - 1);
      outcome.correct += 1;
      outcome.tierAfter = next.tierAfter;
    }

    soundEngine.playCorrect(1);
    setFeedback({
      ...feedback,
      isCorrect: true,
      tierAfter: next.tierAfter,
      overridden: true,
    });
  }, [feedback, masteryMap, onMasteryChange, set.id]);

  const handleAdvance = useCallback(() => {
    if (!feedback) return;
    soundEngine.playClick();
    const nextQ = selectNextQuestion(
      set.questions,
      masteryMap,
      currentQuestion.id,
      onlyQuestionIds
    );
    setFeedback(null);
    setSelectedAnswers([]);
    setTypedInput('');
    setCurrentQuestion(nextQ);
    setTurnIndex((t) => t + 1);
  }, [feedback, set.questions, masteryMap, currentQuestion.id, onlyQuestionIds]);

  const handleFinish = useCallback(() => {
    soundEngine.playComplete();
    stopSpeaking();
    const endStats = computeMasteryStats(set.questions, masteryMap);
    const masteredGain = Math.max(0, endStats.counts.mastered - startingMasteredCount);
    const { tokensEarned, xpEarned } = calculateRewards(correctCount, bestStreak, masteredGain);

    onFinishSession({
      sessionId: `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      setId: set.id,
      setTitle: set.title,
      startedAt,
      endedAt: Date.now(),
      totalAnswered,
      correctCount,
      bestStreak,
      tokensEarned,
      xpEarned,
      startingMasteryPct,
      endingMasteryPct: endStats.masteryPct,
      perQuestion: Object.values(outcomesRef.current),
    });
  }, [
    set.questions,
    set.id,
    set.title,
    masteryMap,
    startingMasteredCount,
    correctCount,
    bestStreak,
    onFinishSession,
    startedAt,
    totalAnswered,
    startingMasteryPct,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const target = e.target as HTMLElement | null;
      const isTextControl =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (feedback) {
        // Don't hijack Enter/Space when focused on a header button or override button
        const isActionBtn =
          target &&
          target.tagName === 'BUTTON' &&
          !target.classList.contains('blk-go-next-overlay');
        if (isActionBtn) return;

        if (
          (e.key === 'Enter' || e.key === ' ') &&
          !e.repeat &&
          performance.now() - feedbackOpenedAtRef.current > 120
        ) {
          e.preventDefault();
          handleAdvance();
        }
        return;
      }

      if (isTextControl) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        speakText(currentQuestion.prompt, settings.speechRate);
        return;
      }

      if (currentQuestion.type === 'mc') {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && idx < displayedAnswers.length) {
          e.preventDefault();
          handleSelectTile(displayedAnswers[idx]);
          return;
        }
        if (isMultiSelect && e.key === 'Enter' && selectedAnswers.length > 0) {
          e.preventDefault();
          handleSubmitMulti();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    feedback,
    handleAdvance,
    currentQuestion.prompt,
    currentQuestion.type,
    settings.speechRate,
    displayedAnswers,
    handleSelectTile,
    isMultiSelect,
    selectedAnswers.length,
    handleSubmitMulti,
  ]);

  const headerModifier = feedback
    ? feedback.isCorrect
      ? 'blk-study-header--correct'
      : 'blk-study-header--incorrect'
    : '';

  return (
    <div className="blk-study-stage">
      {/* Official 55px Top Header Bar (_header_1yw60_1) */}
      <header className={`blk-study-header ${headerModifier}`}>
        <div className="blk-study-header-left">
          <button
            type="button"
            className="blk-study-read-btn"
            onClick={() => speakText(currentQuestion.prompt, settings.speechRate)}
            aria-label="Read question aloud"
            title="Read aloud (R)"
          >
            <SpeakerIcon size={24} />
          </button>
          <img
            src={blook.imagePath}
            alt={blook.name}
            width={28}
            height={28}
            style={{ objectFit: 'contain', flexShrink: 0 }}
          />
          <span className="blk-study-title">{set.title}</span>
        </div>

        {feedback ? (
          <div className="blk-study-header-center">
            {feedback.isCorrect ? 'CORRECT' : 'INCORRECT'}
          </div>
        ) : null}

        <div className="blk-study-header-right">
          {streak >= 2 ? (
            <div className="blk-header-metric" title="Current Streak">
              <FlameIcon size={20} />
              <span>{streak}</span>
            </div>
          ) : null}

          <div className="blk-header-metric" aria-label="Correct answers count">
            <span>{correctCount}</span>
          </div>

          <button
            type="button"
            className="blk-header-action"
            onClick={() => {
              soundEngine.playClick();
              setMasteryDrawerOpen(true);
            }}
            aria-label="Open Mastery Breakdown"
            title="Mastery Breakdown"
          >
            <MasteryLeafIcon size={22} />
            <span>{stats.masteryPct}%</span>
          </button>

          <button
            type="button"
            className="blk-icon-btn"
            onClick={handleFinish}
            aria-label="Finish Study Session"
            title="Finish Study"
          >
            <CheckeredFlagIcon size={24} />
          </button>

          <button
            type="button"
            className="blk-icon-btn"
            onClick={() => {
              soundEngine.playClick();
              onOpenSettings();
            }}
            aria-label="Open Study Settings"
            title="Settings"
          >
            <GearIcon size={28} />
          </button>
        </div>
      </header>

      {/* Main White Stage (_headerlessBody_19ja7_22) */}
      <main className="blk-study-body">
        {/* 100% Mastery Celebration Banner */}
        {stats.isFullyMastered && !celebrateBannerDismissed && !feedback ? (
          <div className="blk-mastery-complete-bar">
            <span style={{ fontWeight: 800 }}>
              100% Mastery Reached! Every question in this set is Mastered.
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="blk-btn blk-btn--sm blk-btn--neutral"
                onClick={() => setCelebrateBannerDismissed(true)}
              >
                Keep Practicing
              </button>
              <button
                type="button"
                className="blk-btn blk-btn--sm blk-btn--green"
                onClick={handleFinish}
              >
                Finish &amp; Claim Rewards
              </button>
            </div>
          </div>
        ) : null}

        {/* Upper 40% Question Text & Optional Image (_questionContainer_19ja7_54) */}
        <section className="blk-question-zone" key={`${currentQuestion.id}-${turnIndex}`}>
          {currentQuestion.imageUrl ? (
            <img
              src={currentQuestion.imageUrl}
              alt="Question visual"
              className="blk-question-image"
              onClick={() => setZoomImageUrl(currentQuestion.imageUrl ?? null)}
            />
          ) : null}

          <div
            className={`blk-question-text ${
              currentQuestion.imageUrl ? 'blk-question-text--with-media' : ''
            }`}
          >
            <MathText text={currentQuestion.prompt} />
          </div>

          {isMultiSelect && !feedback ? (
            <div
              style={{
                fontWeight: 800,
                fontSize: '0.9rem',
                color: 'var(--blk-purple)',
                background: 'rgba(154, 73, 170, 0.1)',
                padding: '4px 12px',
                borderRadius: '999px',
              }}
            >
              Pick all {currentQuestion.correctAnswers.length} right answers
            </div>
          ) : null}
        </section>

        {/* Feedback Banner ("Press Anywhere to Continue") */}
        {feedback ? (
          <>
            <div className="blk-feedback-banner blk-bounce-in">
              <span
                className={`blk-feedback-icon-box ${
                  feedback.isCorrect
                    ? 'blk-feedback-icon-box--correct'
                    : 'blk-feedback-icon-box--incorrect'
                }`}
              >
                {feedback.isCorrect ? (
                  <SolidCheckIcon className="blk-answer-status-icon" />
                ) : (
                  <SolidTimesIcon className="blk-answer-status-icon" />
                )}
              </span>
              <span>Press Anywhere to Continue</span>
            </div>

            {feedback.question.explanation ||
            (!feedback.isCorrect && feedback.question.type === 'typing') ? (
              <div className="blk-feedback-extra">
                {feedback.question.explanation ? (
                  <div className="blk-explanation-chip">
                    <MathText text={feedback.question.explanation} />
                  </div>
                ) : null}
                {!feedback.isCorrect && feedback.question.type === 'typing' ? (
                  <button
                    type="button"
                    className="blk-btn blk-btn--sm blk-btn--neutral"
                    onClick={handleOverrideCorrect}
                  >
                    Actually, I got it right
                  </button>
                ) : null}
              </div>
            ) : null}

            {/* Invisible full-stage click target (_goNext_19ja7_163) */}
            <button
              type="button"
              className="blk-go-next-overlay"
              aria-label="Press anywhere to continue"
              onClick={handleAdvance}
            />
          </>
        ) : null}

        {/* Lower 55% Answer Area */}
        {currentQuestion.type === 'mc' ? (
          <>
            {isMultiSelect && !feedback && selectedAnswers.length > 0 ? (
              <div className="blk-multi-submit-bar">
                <button
                  type="button"
                  className="blk-btn blk-btn--purple blk-btn--display"
                  onClick={handleSubmitMulti}
                >
                  Submit ({selectedAnswers.length})
                </button>
              </div>
            ) : null}

            <section
              className={`blk-answers-zone ${
                displayedAnswers.length <= 2 ? 'blk-answers-zone--two' : ''
              }`}
            >
              {displayedAnswers.map((answer, idx) => {
                const isSelected = selectedAnswers.includes(answer);
                const isTrueCorrect = currentQuestion.correctAnswers.includes(answer);

                let stateClass = `blk-answer-btn--${idx % 4}`;
                let statusIcon: 'check' | 'times' | null = null;

                if (feedback) {
                  const wasChosen = feedback.chosenAnswers.includes(answer);
                  if (feedback.isCorrect) {
                    if (wasChosen || isTrueCorrect) {
                      stateClass = 'blk-answer-btn--correct';
                      statusIcon = 'check';
                    } else {
                      stateClass = 'blk-answer-btn--faded';
                      statusIcon = 'times';
                    }
                  } else if (isTrueCorrect) {
                    stateClass = 'blk-answer-btn--reveal-correct';
                    statusIcon = 'check';
                  } else if (wasChosen) {
                    stateClass = 'blk-answer-btn--wrong';
                    statusIcon = 'times';
                  } else {
                    stateClass = 'blk-answer-btn--faded';
                    statusIcon = 'times';
                  }
                } else if (isSelected) {
                  stateClass += ' blk-answer-btn--selected';
                }

                return (
                  <button
                    key={`${idx}-${answer}`}
                    type="button"
                    disabled={Boolean(feedback)}
                    className={`blk-answer-btn ${stateClass}`}
                    onClick={() => handleSelectTile(answer)}
                  >
                    <div className="blk-answer-back" />
                    <div className="blk-answer-front">
                      {statusIcon === 'check' ? (
                        <SolidCheckIcon className="blk-answer-status-icon" />
                      ) : statusIcon === 'times' ? (
                        <SolidTimesIcon className="blk-answer-status-icon" />
                      ) : null}
                      <span className="blk-answer-text">
                        <MathText text={answer} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </section>
          </>
        ) : (
          <section className="blk-typing-zone">
            {feedback ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  maxWidth: '580px',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    borderRadius: '8px',
                    background: feedback.isCorrect
                      ? 'var(--blk-green-bright)'
                      : 'var(--blk-red-incorrect)',
                    color: '#ffffff',
                    fontSize: 'calc(1.35rem * var(--blk-scale))',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    boxShadow: '0 -5px rgba(0, 0, 0, 0.2) inset',
                  }}
                >
                  {feedback.isCorrect ? (
                    <SolidCheckIcon className="blk-answer-status-icon" />
                  ) : (
                    <SolidTimesIcon className="blk-answer-status-icon" />
                  )}
                  <span>{feedback.userDisplay}</span>
                </div>

                {!feedback.isCorrect && settings.showCorrectOnMiss ? (
                  <div
                    style={{
                      width: '100%',
                      padding: '14px 20px',
                      borderRadius: '8px',
                      background: 'var(--blk-green-reveal)',
                      color: '#ffffff',
                      fontSize: 'calc(1.2rem * var(--blk-scale))',
                      fontWeight: 700,
                      textAlign: 'center',
                      boxShadow: '0 -5px rgba(0, 0, 0, 0.16) inset',
                    }}
                  >
                    Correct Answer:{' '}
                    <MathText text={feedback.question.correctAnswers.join(' / ')} />
                  </div>
                ) : null}

                <div style={{ fontWeight: 700, color: 'var(--blk-text-muted)', fontSize: '0.95rem' }}>
                  {TIER_LABELS[feedback.tierBefore]} → {TIER_LABELS[feedback.tierAfter]}
                </div>
              </div>
            ) : (
              <form className="blk-typing-form" onSubmit={handleSubmitTyping}>
                <label htmlFor="study-typing-answer" className="blk-sr-only">
                  Type your answer
                </label>
                <input
                  ref={typingInputRef}
                  id="study-typing-answer"
                  type="text"
                  className="blk-typing-input"
                  value={typedInput}
                  onChange={(e) => setTypedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.nativeEvent.isComposing || e.keyCode === 229) {
                        return;
                      }
                      handleSubmitTyping();
                    }
                  }}
                  placeholder="Type your answer..."
                  autoComplete="off"
                />
                <button
                  type="submit"
                  className="blk-btn blk-btn--green blk-btn--lg blk-btn--display"
                  disabled={!typedInput.trim()}
                >
                  Submit Answer
                </button>
              </form>
            )}
          </section>
        )}
      </main>

      <MasteryDrawer
        open={masteryDrawerOpen}
        onClose={() => setMasteryDrawerOpen(false)}
        setTitle={set.title}
        questions={set.questions}
        masteryMap={masteryMap}
      />

      <ModalDialog
        open={Boolean(zoomImageUrl)}
        onClose={() => setZoomImageUrl(null)}
        title="Question Image"
        wide
      >
        {zoomImageUrl ? (
          <img
            src={zoomImageUrl}
            alt="Zoomed question visual"
            style={{ width: '100%', maxHeight: '70dvh', objectFit: 'contain' }}
          />
        ) : null}
      </ModalDialog>
    </div>
  );
}
