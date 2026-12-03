import { useEffect, useMemo, useState } from 'react';
import { getBlookById } from '../assets/blooks';
import { soundEngine } from '../audio/soundEngine';
import { TokenIcon } from '../components/icons/BlooketIcons';
import { MathText } from '../components/MathText';
import { TIER_COLORS, TIER_LABELS } from '../engine/mastery';
import type { SessionResult } from '../types/study';

interface StudySummaryViewProps {
  result: SessionResult;
  equippedBlookId: string;
  onStudyMissedOnly: (missedIds: Set<string>) => void;
  onContinueStudying: () => void;
  onBackToSets: () => void;
}

type BreakdownFilter = 'all' | 'missed';

export function StudySummaryView({
  result,
  equippedBlookId,
  onStudyMissedOnly,
  onContinueStudying,
  onBackToSets,
}: StudySummaryViewProps) {
  const [filter, setFilter] = useState<BreakdownFilter>('all');
  const [animatedTokens, setAnimatedTokens] = useState(0);

  const blook = getBlookById(equippedBlookId);
  const accuracy =
    result.totalAnswered > 0
      ? Math.round((result.correctCount / result.totalAnswered) * 100)
      : 0;

  const missedQuestionIds = useMemo(
    () =>
      new Set(
        result.perQuestion
          .filter((q) => q.incorrect > 0 || q.tierAfter === 'needs_review')
          .map((q) => q.questionId)
      ),
    [result.perQuestion]
  );

  const filteredBreakdown = useMemo(() => {
    if (filter === 'missed') {
      return result.perQuestion.filter((item) => item.incorrect > 0);
    }
    return result.perQuestion;
  }, [result.perQuestion, filter]);

  useEffect(() => {
    const start = performance.now();
    const duration = 600;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedTokens(Math.round(result.tokensEarned * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [result.tokensEarned]);

  return (
    <div
      className="blk-checkers-bg"
      style={{ minHeight: '100dvh', padding: '28px 18px 48px' }}
    >
      <div
        className="blk-card blk-bounce-in"
        style={{
          maxWidth: '780px',
          margin: '0 auto',
          padding: '0 0 26px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '8px',
            background: 'var(--blk-purple)',
            boxShadow: '0 -7px rgba(0, 0, 0, 0.2) inset',
            padding: '24px 20px 28px',
            color: '#ffffff',
          }}
        >
          <img
            src={blook.imagePath}
            alt={blook.name}
            width={88}
            height={88}
            className="blk-float"
            style={{ objectFit: 'contain' }}
          />
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--blk-font-display)',
              fontWeight: 400,
              fontSize: '2.05rem',
              color: '#ffffff',
              textShadow: '0 3px 0 rgba(0, 0, 0, 0.22)',
            }}
          >
            Nice Work!
          </h1>
          <div style={{ opacity: 0.92, fontWeight: 800 }}>
            {result.setTitle}
          </div>
        </div>

        <div style={{ padding: '0 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Stat Tiles */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
              gap: '12px',
            }}
          >
            <StatTile label="Accuracy" value={`${accuracy}%`} accent="var(--blk-tile-green)" />
            <StatTile
              label="Correct"
              value={`${result.correctCount}/${result.totalAnswered}`}
              accent="var(--blk-tile-blue)"
            />
            <StatTile label="Best Streak" value={`${result.bestStreak}`} accent="var(--blk-tile-orange)" />
            <StatTile
              label="Mastery"
              value={`${result.endingMasteryPct}%`}
              sub={`${result.startingMasteryPct}% → ${result.endingMasteryPct}%`}
              accent="var(--blk-purple)"
            />
          </div>

          {/* Tokens Reward Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              padding: '14px 20px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #4f3b9b 0%, #9a49aa 100%)',
              color: '#ffffff',
            }}
          >
            <TokenIcon size={36} />
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, opacity: 0.9 }}>
                Tokens Earned
              </div>
              <div style={{ fontFamily: 'var(--blk-font-display)', fontSize: '1.8rem' }}>
                +{animatedTokens}
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {missedQuestionIds.size > 0 ? (
              <button
                type="button"
                className="blk-btn blk-btn--orange blk-btn--display"
                onClick={() => {
                  soundEngine.playClick();
                  onStudyMissedOnly(missedQuestionIds);
                }}
              >
                Practice Missed ({missedQuestionIds.size})
              </button>
            ) : null}
            <button
              type="button"
              className="blk-btn blk-btn--green blk-btn--display"
              onClick={() => {
                soundEngine.playClick();
                onContinueStudying();
              }}
            >
              Study Again
            </button>
            <button
              type="button"
              className="blk-btn blk-btn--cyan blk-btn--display"
              onClick={() => {
                soundEngine.playClick();
                onBackToSets();
              }}
            >
              Home
            </button>
          </div>

          {/* Question Review */}
          {result.perQuestion.length > 0 ? (
            <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900 }}>
                  Question Review
                </h2>
                {missedQuestionIds.size > 0 ? (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {(
                      [
                        ['all', 'All'],
                        ['missed', 'Missed'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className={`blk-filter-pill ${filter === key ? 'blk-filter-pill--active' : ''}`}
                        onClick={() => setFilter(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '260px',
                  overflowY: 'auto',
                }}
              >
                {filteredBreakdown.map((item) => (
                  <div
                    key={item.questionId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '2px solid var(--blk-border)',
                      background: 'var(--blk-surface-muted)',
                    }}
                  >
                    <div style={{ flex: 1, fontWeight: 700 }}>
                      <MathText text={item.prompt} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <span style={{ fontWeight: 800, fontSize: '0.85rem' }}>
                        ✓ {item.correct} / ✕ {item.incorrect}
                      </span>
                      <span
                        className="blk-tier-pill"
                        style={{ background: TIER_COLORS[item.tierAfter] }}
                      >
                        {TIER_LABELS[item.tierAfter]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent: string;
}) {
  return (
    <div
      style={{
        padding: '14px',
        borderRadius: '12px',
        border: '2px solid var(--blk-border)',
        background: 'var(--blk-surface-muted)',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--blk-text-muted)' }}>
        {label}
      </div>
      <div
        style={{
          fontFamily: 'var(--blk-font-display)',
          fontSize: '1.75rem',
          color: accent,
          marginTop: '2px',
        }}
      >
        {value}
      </div>
      {sub ? (
        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--blk-text-muted)' }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
}
