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

type BlookSize = 'sm' | 'md' | 'lg';

interface PerimeterBlook {
  id: string;
  size: BlookSize;
  style: CSSProperties & Record<`--${string}`, string>;
  hideSm: boolean;
  edgeOnly?: boolean;
}

const CAST_BLOOKS: PerimeterBlook[] = [
  { id: 'astronaut', size: 'sm', style: { top: '16%', left: '1.2%', '--rot': '-11deg', '--dur': '4.1s', '--delay': '0s' }, hideSm: false, edgeOnly: true },
  { id: 'owl', size: 'sm', style: { top: '4%', left: '42%', '--rot': '8deg', '--dur': '3.9s', '--delay': '0.7s' }, hideSm: true },
  { id: 'frog', size: 'sm', style: { top: '16%', right: '2.5%', '--rot': '9deg', '--dur': '4.3s', '--delay': '1.1s' }, hideSm: false },
  { id: 'rainbowastronaut', size: 'lg', style: { top: '48%', left: '1.2%', '--rot': '-12deg', '--dur': '5s', '--delay': '0.9s' }, hideSm: true, edgeOnly: true },
  { id: 'king', size: 'md', style: { top: '46%', right: '1.5%', '--rot': '11deg', '--dur': '4.8s', '--delay': '0.5s' }, hideSm: true, edgeOnly: true },
  { id: 'unicorn', size: 'lg', style: { bottom: '4%', left: '2.5%', '--rot': '8deg', '--dur': '4.4s', '--delay': '0.2s' }, hideSm: true },
  { id: 'megabot', size: 'md', style: { bottom: '4%', left: '34%', '--rot': '-7deg', '--dur': '4.7s', '--delay': '0.6s' }, hideSm: true },
  { id: 'dragon', size: 'lg', style: { bottom: '4%', right: '2.5%', '--rot': '-9deg', '--dur': '4.6s', '--delay': '0.4s' }, hideSm: true },
  { id: 'fox', size: 'sm', style: { top: '26%', left: '46%', '--rot': '7deg', '--dur': '4.2s', '--delay': '0.3s' }, hideSm: true },
  { id: 'wizard', size: 'sm', style: { bottom: '18%', right: '2%', '--rot': '-10deg', '--dur': '4.5s', '--delay': '0.8s' }, hideSm: true, edgeOnly: true },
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
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, textarea, select')
      ) {
        return;
      }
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
      {/* Floating Blook cast */}
      <div className="blk-title-backdrop" aria-hidden="true">
        {CAST_BLOOKS.map((b) => {
          const sizeClass =
            b.size === 'sm'
              ? 'blk-title-blook--sm'
              : b.size === 'lg'
                ? 'blk-title-blook--lg'
                : '';
          return (
            <img
              key={b.id}
              src={getBlookById(b.id).imagePath}
              alt=""
              className={`blk-title-blook ${sizeClass} ${b.hideSm ? 'blk-title-blook--hide-sm' : ''} ${b.edgeOnly ? 'blk-title-blook--edge' : ''}`}
              style={b.style}
            />
          );
        })}
      </div>

      <div className="blk-title-shell">
        <header className="blk-title-nav">
          <div className="blk-title-nav-stats">
            <div className="blk-title-chip">
              <TokenIcon size={18} />
              <span>{tokens.toLocaleString()} Tokens</span>
            </div>
            <div className="blk-title-chip">
              <span>
                {setCount} {setCount === 1 ? 'Set' : 'Sets'} Ready
              </span>
            </div>
          </div>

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
        </header>

        <main className="blk-title-hero blk-bounce-in">
          <div className="blk-title-copy">
            <span className="blk-title-stamp">STUDY MODE</span>

            <h1 className="blk-title-wordmark">
              <span>open</span>
              <span>blook</span>
            </h1>

            <p className="blk-title-tagline">
              Build your study sets, master tough questions, and earn Tokens at your own pace.
            </p>

            <div className="blk-title-actions">
              <button
                type="button"
                className="blk-btn blk-btn--green blk-btn--lg blk-btn--display blk-title-play-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  soundEngine.unlock();
                  soundEngine.playClick();
                  onPlay();
                }}
              >
                PLAY
              </button>

              <span className="blk-title-kbd-hint">
                Press <kbd>Enter</kbd> to play
              </span>
            </div>
          </div>

          <div className="blk-title-showcase" aria-label={`Equipped Blook: ${equipped.name}`}>
            <img
              src={assetUrl('assets/scenes/space.svg')}
              alt=""
              aria-hidden="true"
              className="blk-title-scene-card blk-title-scene-card--back-left"
            />
            <img
              src={assetUrl('assets/scenes/wonderland.svg')}
              alt=""
              aria-hidden="true"
              className="blk-title-scene-card blk-title-scene-card--back-right"
            />
            <img
              src={assetUrl('assets/scenes/medieval.svg')}
              alt=""
              aria-hidden="true"
              className="blk-title-scene-card blk-title-scene-card--front"
            />

            <img
              src={getBlookById('alien').imagePath}
              alt=""
              aria-hidden="true"
              className="blk-title-showcase-blook"
              style={{ top: '-4%', left: '43%', '--rot': '-8deg', '--dur': '4.1s', '--delay': '0.2s' } as CSSProperties}
            />
            <img
              src={getBlookById('kingofhearts').imagePath}
              alt=""
              aria-hidden="true"
              className="blk-title-showcase-blook"
              style={{ bottom: '4%', right: '3%', '--rot': '10deg', '--dur': '4.5s', '--delay': '0.7s' } as CSSProperties}
            />

            <div className="blk-title-mascot-card">
              <img
                src={equipped.imagePath}
                alt={equipped.name}
                width={76}
                height={76}
                className="blk-float"
                style={{ objectFit: 'contain' }}
              />
              <span className="blk-title-mascot-name">{equipped.name}</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
