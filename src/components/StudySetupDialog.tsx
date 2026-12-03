import { getBlookById } from '../assets/blooks';
import { soundEngine } from '../audio/soundEngine';
import { computeMasteryStats } from '../engine/mastery';
import type { QuestionSet, SetMasteryMap, StudySettings } from '../types/study';
import { ModalDialog } from './ModalDialog';

interface StudySetupDialogProps {
  open: boolean;
  set: QuestionSet | null;
  masteryMap: SetMasteryMap;
  settings: StudySettings;
  onUpdateSettings: (patch: Partial<StudySettings>) => void;
  onStart: (resetMastery: boolean) => void;
  onClose: () => void;
}

export function StudySetupDialog({
  open,
  set,
  masteryMap,
  settings,
  onUpdateSettings,
  onStart,
  onClose,
}: StudySetupDialogProps) {
  if (!set) {
    return (
      <ModalDialog open={false} onClose={onClose} title="Ready to Study?">
        <div />
      </ModalDialog>
    );
  }

  const stats = computeMasteryStats(set.questions, masteryMap);
  const hasProgress = stats.counts.unknown < stats.total;
  const coverBlook = getBlookById(set.coverBlookId);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Ready to Study?"
      footer={
        <>
          <button type="button" className="blk-btn blk-btn--neutral" onClick={onClose}>
            Back
          </button>
          {hasProgress ? (
            <button
              type="button"
              className="blk-btn blk-btn--orange"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                onStart(true);
              }}
            >
              Start Over
            </button>
          ) : null}
          <button
            type="button"
            className="blk-btn blk-btn--green blk-btn--display"
            autoFocus
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              onStart(false);
            }}
          >
            {hasProgress ? 'Keep Going' : 'Start Studying'}
          </button>
        </>
      }
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '14px',
          borderRadius: '12px',
          background: set.coverColor || 'var(--blk-cyan)',
          color: '#ffffff',
        }}
      >
        <img
          src={coverBlook.imagePath}
          alt={coverBlook.name}
          width={54}
          height={54}
          style={{ objectFit: 'contain' }}
        />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'var(--blk-font-display)', fontSize: '1.25rem' }}>
            {set.title}
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.92rem', opacity: 0.94 }}>
            {set.questions.length} Questions &bull; Mastery: {stats.masteryPct}%
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <label style={toggleRowStyle}>
          <span>
            <strong>Shuffle Answers</strong>
            <div style={subLabelStyle}>Mix up multiple-choice button order</div>
          </span>
          <input
            type="checkbox"
            checked={settings.randomizeAnswers}
            onChange={(e) => onUpdateSettings({ randomizeAnswers: e.target.checked })}
            style={checkboxStyle}
          />
        </label>

        <label style={toggleRowStyle}>
          <span>
            <strong>Music</strong>
            <div style={subLabelStyle}>Play music while studying</div>
          </span>
          <input
            type="checkbox"
            checked={settings.musicEnabled}
            onChange={(e) => {
              soundEngine.unlock();
              onUpdateSettings({ musicEnabled: e.target.checked });
            }}
            style={checkboxStyle}
          />
        </label>
      </div>
    </ModalDialog>
  );
}

const toggleRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  padding: '11px 14px',
  borderRadius: '10px',
  border: '2px solid var(--blk-border)',
  background: 'var(--blk-surface-muted)',
  cursor: 'pointer',
};

const subLabelStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: 'var(--blk-text-muted)',
  fontWeight: 600,
};

const checkboxStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  accentColor: 'var(--blk-cyan)',
  cursor: 'pointer',
};
