import {
  computeMasteryStats,
  defaultQuestionMastery,
  TIER_COLORS,
  TIER_LABELS,
  TIER_ORDER,
} from '../engine/mastery';
import type { Question, SetMasteryMap } from '../types/study';
import { MathText } from './MathText';
import { ModalDialog } from './ModalDialog';

interface MasteryDrawerProps {
  open: boolean;
  onClose: () => void;
  setTitle: string;
  questions: Question[];
  masteryMap: SetMasteryMap;
}

export function MasteryDrawer({
  open,
  onClose,
  setTitle,
  questions,
  masteryMap,
}: MasteryDrawerProps) {
  const stats = computeMasteryStats(questions, masteryMap);
  const displayOrder = [...TIER_ORDER].reverse(); // Mastered -> Unknown

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Mastery Breakdown"
      wide
      footer={
        <button type="button" className="blk-btn blk-btn--cyan" onClick={onClose}>
          Back to Study
        </button>
      }
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontWeight: 900, fontSize: '1.1rem' }}>{setTitle}</div>
          <div style={{ color: 'var(--blk-text-muted)', fontWeight: 700, fontSize: '0.9rem' }}>
            {stats.counts.mastered} of {stats.total} questions mastered
          </div>
        </div>
        <div
          style={{
            fontFamily: 'var(--blk-font-display)',
            fontSize: '2rem',
            color: 'var(--blk-tile-green)',
          }}
        >
          {stats.masteryPct}%
        </div>
      </div>

      {/* Stacked 5-tier bar */}
      <div className="blk-mastery-bar" style={{ height: '16px' }}>
        {displayOrder.map((tier) => {
          const pct = stats.total > 0 ? (stats.counts[tier] / stats.total) * 100 : 0;
          if (pct === 0) return null;
          return (
            <div
              key={tier}
              style={{
                width: `${pct}%`,
                background: TIER_COLORS[tier],
                transition: 'width 0.25s ease',
              }}
              title={`${TIER_LABELS[tier]}: ${stats.counts[tier]}`}
            />
          );
        })}
      </div>

      {/* 5-tier summary pills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '8px',
        }}
      >
        {displayOrder.map((tier) => (
          <div
            key={tier}
            style={{
              padding: '10px',
              borderRadius: '10px',
              border: '2px solid var(--blk-border)',
              background: 'var(--blk-surface-muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span className="blk-tier-pill" style={{ background: TIER_COLORS[tier], alignSelf: 'flex-start' }}>
              {TIER_LABELS[tier]}
            </span>
            <strong style={{ fontSize: '1.35rem' }}>{stats.counts[tier]}</strong>
          </div>
        ))}
      </div>

      {/* Per-question status list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {questions.map((q, idx) => {
          const entry = masteryMap[q.id] ?? defaultQuestionMastery(q.id);
          return (
            <div
              key={q.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '10px 12px',
                borderRadius: '10px',
                border: '2px solid var(--blk-border)',
                background: 'var(--blk-surface)',
              }}
            >
              <div style={{ flex: 1, fontWeight: 700, fontSize: '0.95rem' }}>
                <span style={{ color: 'var(--blk-text-muted)', marginRight: '6px' }}>
                  #{idx + 1}
                </span>
                <MathText text={q.prompt} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--blk-text-muted)' }}>
                  ✓ {entry.correctCount} / ✕ {entry.incorrectCount}
                </span>
                <span className="blk-tier-pill" style={{ background: TIER_COLORS[entry.tier] }}>
                  {TIER_LABELS[entry.tier]}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </ModalDialog>
  );
}
