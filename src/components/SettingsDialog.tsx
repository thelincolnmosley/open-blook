import type { StudySettings, TextScale } from '../types/study';
import { ModalDialog } from './ModalDialog';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  settings: StudySettings;
  onUpdate: (patch: Partial<StudySettings>) => void;
}

const SCALES: Array<{ value: TextScale; label: string }> = [
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Normal' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'XL' },
];

export function SettingsDialog({ open, onClose, settings, onUpdate }: SettingsDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Settings"
      footer={
        <button type="button" className="blk-btn blk-btn--green" onClick={onClose}>
          Done
        </button>
      }
    >
      <section style={sectionStyle}>
        <div style={rowStyle}>
          <label htmlFor="set-sfx">
            <strong>Sound Effects</strong>
          </label>
          <input
            id="set-sfx"
            type="checkbox"
            checked={settings.sfxEnabled}
            onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
            style={checkStyle}
          />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ minWidth: '105px', fontWeight: 700, fontSize: '0.9rem' }}>
            SFX Volume
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
            style={{ flex: 1 }}
          />
        </label>
      </section>

      <section style={sectionStyle}>
        <div style={rowStyle}>
          <label htmlFor="set-music">
            <strong>Music</strong>
          </label>
          <input
            id="set-music"
            type="checkbox"
            checked={settings.musicEnabled}
            onChange={(e) => onUpdate({ musicEnabled: e.target.checked })}
            style={checkStyle}
          />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ minWidth: '105px', fontWeight: 700, fontSize: '0.9rem' }}>
            Music Volume
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.musicVolume}
            onChange={(e) => onUpdate({ musicVolume: Number(e.target.value) })}
            style={{ flex: 1 }}
          />
        </label>
      </section>

      <section style={sectionStyle}>
        <div style={rowStyle}>
          <label htmlFor="set-tts">
            <strong>Read Questions Aloud</strong>
          </label>
          <input
            id="set-tts"
            type="checkbox"
            checked={settings.autoReadAloud}
            onChange={(e) => onUpdate({ autoReadAloud: e.target.checked })}
            style={checkStyle}
          />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ minWidth: '105px', fontWeight: 700, fontSize: '0.9rem' }}>
            Voice Speed ({settings.speechRate.toFixed(1)}x)
          </span>
          <input
            type="range"
            min={0.7}
            max={1.5}
            step={0.1}
            value={settings.speechRate}
            onChange={(e) => onUpdate({ speechRate: Number(e.target.value) })}
            style={{ flex: 1 }}
          />
        </label>
      </section>

      <section style={sectionStyle}>
        <div style={{ fontWeight: 800, marginBottom: '2px' }}>Text Size</div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {SCALES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`blk-btn blk-btn--sm ${
                settings.textScale === s.value ? 'blk-btn--cyan' : 'blk-btn--neutral'
              }`}
              onClick={() => onUpdate({ textScale: s.value })}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div style={{ ...rowStyle, marginTop: '6px' }}>
          <label htmlFor="set-hc">
            <strong>High Contrast</strong>
          </label>
          <input
            id="set-hc"
            type="checkbox"
            checked={settings.highContrast}
            onChange={(e) => onUpdate({ highContrast: e.target.checked })}
            style={checkStyle}
          />
        </div>
      </section>

      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--blk-text-muted)', textAlign: 'center' }}>
        Shortcuts: <code>1</code>–<code>4</code> Answer &bull; <code>Enter</code> / <code>Space</code> Next &bull; <code>R</code> Read Aloud
      </div>
    </ModalDialog>
  );
}

const sectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  padding: '12px 14px',
  borderRadius: '12px',
  border: '2px solid var(--blk-border)',
  background: 'var(--blk-surface-muted)',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
};

const checkStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  accentColor: 'var(--blk-cyan)',
  cursor: 'pointer',
};
