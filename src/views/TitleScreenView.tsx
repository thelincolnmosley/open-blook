import { useEffect, type CSSProperties } from 'react';
import { getBlookById } from '../assets/blooks';
import { soundEngine } from '../audio/soundEngine';
import { SpeakerIcon, TokenIcon } from '../components/icons/BlooketIcons';
import { assetUrl } from '../utils/assetUrl';

interface TitleScreenViewProps {
  equippedBlookId: string;
  tokens: number;
  setCount: number;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onPlay: () => void;
}

const CAST_BLOOKS = [
  { id: 'astronaut', style: { top: '12%', left: '8%', '--rot': '-10deg', '--dur': '4.1s', '--delay': '0s' }, hideSm: false },
  { id: 'dragon', style: { top: '15%', right: '9%', '--rot': '9deg', '--dur': '4.6s', '--delay': '0.4s' }, hideSm: false },
  { id: 'owl', style: { bottom: '15%', left: '9%', '--rot': '8deg', '--dur': '3.9s', '--delay': '0.7s' }, hideSm: false },
  { id: 'unicorn', style: { bottom: '14%', right: '10%', '--rot': '-8deg', '--dur': '4.4s', '--delay': '0.2s' }, hideSm: false },
  { id: 'rainbowastronaut', style: { top: '44%', left: '4%', '--rot': '-12deg', '--dur': '5s', '--delay': '0.9s' }, hideSm: true },
  { id: 'king', style: { top: '42%', right: '4%', '--rot': '11deg', '--dur': '4.8s', '--delay': '0.5s' }, hideSm: true },
  { id: 'frog', style: { top: '8%', left: '28%', '--rot': '6deg', '--dur': '4.3s', '--delay': '1.1s' }, hideSm: true },
  { id: 'megabot', style: { bottom: '8%', right: '28%', '--rot': '-6deg', '--dur': '4.7s', '--delay': '0.6s' }, hideSm: true },
];

export function TitleScreenView({
  equippedBlookId,
  tokens,
  setCount,
  musicEnabled,
  onToggleMusic,
  onPlay,
}: TitleScreenViewProps) {
  const equipped = getBlookById(equippedBlookId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playClick();
        onPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPlay]);

  return (
    <div
      className="blk-title-stage blk-checkers-bg"
      onPointerDown={() => soundEngine.unlock()}
    >
      {/* Official Blooket Scenic Landing Artwork */}
      <img
        src={assetUrl('assets/scenes/space.svg')}
        alt=""
        aria-hidden="true"
        className="blk-title-scene-card"
        style={{ top: '5%', left: '-3%', '--rot': '-11deg' } as CSSProperties}
      />
      <img
        src={assetUrl('assets/scenes/medieval.svg')}
        alt=""
        aria-hidden="true"
        className="blk-title-scene-card"
        style={{ top: '7%', right: '-3%', '--rot': '10deg', animationDelay: '1.2s' } as CSSProperties}
      />
      <img
        src={assetUrl('assets/scenes/wonderland.svg')}
        alt=""
        aria-hidden="true"
        className="blk-title-scene-card"
        style={{ bottom: '-4%', left: '50%', marginLeft: '-155px', '--rot': '-3deg', animationDelay: '0.6s' } as CSSProperties}
      />

      {/* Floating Official Vector Blooks */}
      {CAST_BLOOKS.map((b) => (
        <img
          key={b.id}
          src={getBlookById(b.id).imagePath}
          alt=""
          aria-hidden="true"
          className={`blk-title-blook ${b.hideSm ? 'blk-title-blook--hide-sm' : ''}`}
          style={b.style as CSSProperties}
        />
      ))}

      {/* Top-Right Music On/Off Toggle */}
      <div
        style={{
          position: 'absolute',
          top: '18px',
          right: '20px',
          zIndex: 10,
        }}
      >
        <button
          type="button"
          className={`blk-btn blk-btn--sm ${musicEnabled ? 'blk-btn--purple' : 'blk-btn--dark'}`}
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.unlock();
            soundEngine.playClick();
            onToggleMusic();
          }}
          aria-pressed={musicEnabled}
        >
          <SpeakerIcon size={18} />
          Music: {musicEnabled ? 'On' : 'Off'}
        </button>
      </div>

      {/* Center Video-Game Title Hero */}
      <main
        className="blk-bounce-in"
        style={{
          position: 'relative',
          zIndex: 5,
          maxWidth: '580px',
          width: '100%',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          padding: '32px 26px',
          borderRadius: '24px',
          background: 'rgba(15, 23, 42, 0.34)',
          border: '4px solid rgba(255, 255, 255, 0.32)',
          backdropFilter: 'blur(8px)',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.32)',
        }}
      >
        <div
          style={{
            width: '104px',
            height: '104px',
            borderRadius: '24px',
            background: 'rgba(255, 255, 255, 0.2)',
            border: '3px solid rgba(255, 255, 255, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px',
            boxShadow: '0 8px 0 rgba(0, 0, 0, 0.22)',
          }}
        >
          <img
            src={equipped.imagePath}
            alt={equipped.name}
            width={78}
            height={78}
            className="blk-float"
            style={{ objectFit: 'contain' }}
          />
        </div>

        <div>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--blk-font-display)',
              fontWeight: 400,
              fontSize: 'clamp(2.5rem, 7vw, 4.1rem)',
              lineHeight: 1.02,
              letterSpacing: '0.02em',
              color: '#ffffff',
              textShadow: '0 6px 0 rgba(0, 0, 0, 0.32)',
            }}
          >
            open blook
          </h1>

          <div
            style={{
              display: 'inline-block',
              marginTop: '10px',
              background: 'var(--blk-cyan)',
              boxShadow: '0 -4px rgba(0, 0, 0, 0.22) inset',
              padding: '5px 16px 8px',
              borderRadius: '9px',
              fontFamily: 'var(--blk-font-display)',
              fontSize: '1.05rem',
              letterSpacing: '0.06em',
            }}
          >
            STUDY MODE
          </div>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '1.15rem',
            fontWeight: 800,
            color: 'rgba(255, 255, 255, 0.94)',
            maxWidth: '420px',
          }}
        >
          Pick a set, level up your mastery, and play!
        </p>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(0, 0, 0, 0.28)',
            padding: '6px 14px',
            borderRadius: '999px',
            fontWeight: 800,
            fontSize: '0.95rem',
          }}
        >
          <TokenIcon size={18} />
          <span>{tokens.toLocaleString()} Tokens</span>
          <span>&bull;</span>
          <span>
            {setCount} {setCount === 1 ? 'Set' : 'Sets'} Ready
          </span>
        </div>

        <button
          type="button"
          className="blk-btn blk-btn--green blk-btn--lg blk-btn--display blk-title-play-btn"
          style={{
            minWidth: '230px',
            fontSize: '1.65rem',
            padding: '15px 38px 21px',
            marginTop: '4px',
          }}
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.unlock();
            soundEngine.playClick();
            onPlay();
          }}
        >
          PLAY
        </button>

        <div style={{ fontSize: '0.85rem', fontWeight: 700, opacity: 0.85 }}>
          Press Enter or click PLAY to start
        </div>
      </main>
    </div>
  );
}
