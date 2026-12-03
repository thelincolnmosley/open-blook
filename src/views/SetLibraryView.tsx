import { useMemo, useState } from 'react';
import { getBlookById } from '../assets/blooks';
import { soundEngine } from '../audio/soundEngine';
import {
  GearIcon,
  PlusIcon,
  TokenIcon,
  UploadIcon,
} from '../components/icons/BlooketIcons';
import { ModalDialog } from '../components/ModalDialog';
import { computeMasteryStats, TIER_COLORS, TIER_ORDER } from '../engine/mastery';
import type { QuestionSet, SetMasteryMap, UserProfile } from '../types/study';
import { assetUrl } from '../utils/assetUrl';

interface SetLibraryViewProps {
  sets: QuestionSet[];
  masteryBySet: Record<string, SetMasteryMap>;
  profile: UserProfile;
  onGoTitle: () => void;
  onOpenBlookLocker: () => void;
  onOpenSettings: () => void;
  onOpenImport: () => void;
  onCreateNewSet: () => void;
  onEditSet: (set: QuestionSet) => void;
  onDeleteSet: (setId: string) => void;
  onLaunchStudy: (set: QuestionSet) => void;
}

export function SetLibraryView({
  sets,
  masteryBySet,
  profile,
  onGoTitle,
  onOpenBlookLocker,
  onOpenSettings,
  onOpenImport,
  onCreateNewSet,
  onEditSet,
  onDeleteSet,
  onLaunchStudy,
}: SetLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<QuestionSet | null>(null);

  const equippedBlook = getBlookById(profile.equippedBlookId);

  const filteredSets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sets;
    return sets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
  }, [sets, query]);

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#f7f7f7' }}>
      <header className="blk-topbar">
        <button
          type="button"
          className="blk-brand"
          onClick={() => {
            soundEngine.playClick();
            onGoTitle();
          }}
          style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer' }}
          title="Back to Title Screen"
        >
          <span className="blk-wordmark">open blook</span>
          <span className="blk-mode-pill">STUDY</span>
        </button>

        <div className="blk-profile-strip">
          <div className="blk-stat-chip" title="Study Tokens">
            <TokenIcon size={20} />
            <span>{profile.tokens.toLocaleString()}</span>
          </div>
          <button
            type="button"
            className="blk-blook-chip"
            onClick={() => {
              soundEngine.playClick();
              onOpenBlookLocker();
            }}
            aria-label="Pick your Blook"
          >
            <img
              src={equippedBlook.imagePath}
              alt={equippedBlook.name}
              width={30}
              height={30}
              style={{ objectFit: 'contain' }}
            />
            <span>{equippedBlook.name}</span>
          </button>
          <button
            type="button"
            className="blk-icon-btn"
            onClick={() => {
              soundEngine.playClick();
              onOpenSettings();
            }}
            aria-label="Open Settings"
          >
            <GearIcon size={26} />
          </button>
        </div>
      </header>

      <main className="blk-library-main" style={{ width: '100%' }}>
        <div className="blk-toolbar">
          <div className="blk-search-wrap">
            <label htmlFor="library-search" className="blk-sr-only">
              Search study sets
            </label>
            <input
              id="library-search"
              type="search"
              className="blk-input"
              placeholder="Search sets..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="blk-btn blk-btn--purple"
              onClick={() => {
                soundEngine.playClick();
                onOpenImport();
              }}
            >
              <UploadIcon size={18} />
              Import
            </button>
            <button
              type="button"
              className="blk-btn blk-btn--green"
              onClick={() => {
                soundEngine.playClick();
                onCreateNewSet();
              }}
            >
              <PlusIcon size={18} />
              New Set
            </button>
          </div>
        </div>

        {filteredSets.length === 0 ? (
          <div
            className="blk-card"
            style={{
              padding: '36px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <img src={assetUrl('assets/blooks/owl.svg')} alt="" width={68} height={68} />
            <h2 style={{ margin: 0, fontFamily: 'var(--blk-font-display)', fontWeight: 400 }}>
              No sets match &ldquo;{query}&rdquo;
            </h2>
            <p style={{ margin: 0, color: 'var(--blk-text-muted)', fontWeight: 700 }}>
              Try another search, or make a new study set!
            </p>
          </div>
        ) : (
          <div className="blk-sets-grid">
            {filteredSets.map((set) => {
              const blook = getBlookById(set.coverBlookId);
              const stats = computeMasteryStats(set.questions, masteryBySet[set.id] ?? {});
              const displayOrder = [...TIER_ORDER].reverse();

              return (
                <article key={set.id} className="blk-card blk-set-card">
                  <div
                    className="blk-set-banner blk-checkers-bg"
                    style={{ backgroundColor: set.coverColor || '#0bc2cf' }}
                  >
                    <div className="blk-set-blook-frame">
                      <img
                        src={blook.imagePath}
                        alt={blook.name}
                        width={46}
                        height={46}
                        style={{ objectFit: 'contain' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h2
                        style={{
                          margin: 0,
                          fontFamily: 'var(--blk-font-display)',
                          fontWeight: 400,
                          fontSize: '1.2rem',
                          textShadow: '0 2px 0 rgba(0,0,0,0.22)',
                          lineHeight: 1.2,
                        }}
                      >
                        {set.title}
                      </h2>
                      <div style={{ fontSize: '0.86rem', fontWeight: 800, opacity: 0.95, marginTop: '4px' }}>
                        {set.questions.length} {set.questions.length === 1 ? 'Question' : 'Questions'}
                      </div>
                    </div>
                  </div>

                  <div className="blk-set-body">
                    <p
                      style={{
                        margin: 0,
                        color: 'var(--blk-text-muted)',
                        fontWeight: 700,
                        fontSize: 'calc(0.92rem * var(--blk-scale))',
                        lineHeight: 1.35,
                      }}
                    >
                      {set.description || 'Ready to study!'}
                    </p>

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.84rem',
                          fontWeight: 800,
                          marginBottom: '6px',
                        }}
                      >
                        <span>Mastery</span>
                        <span style={{ color: stats.isFullyMastered ? 'var(--blk-tile-green)' : 'var(--blk-text)' }}>
                          {stats.masteryPct}%
                        </span>
                      </div>
                      <div className="blk-mastery-bar">
                        {displayOrder.map((tier) => {
                          const pct = stats.total > 0 ? (stats.counts[tier] / stats.total) * 100 : 0;
                          if (pct === 0) return null;
                          return (
                            <div
                              key={tier}
                              style={{ width: `${pct}%`, background: TIER_COLORS[tier] }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' }}>
                      <button
                        type="button"
                        className="blk-btn blk-btn--green blk-btn--display"
                        style={{ flex: '1 1 120px' }}
                        onClick={() => {
                          soundEngine.unlock();
                          soundEngine.playClick();
                          onLaunchStudy(set);
                        }}
                      >
                        Study
                      </button>
                      <button
                        type="button"
                        className="blk-btn blk-btn--sm blk-btn--neutral"
                        onClick={() => {
                          soundEngine.playClick();
                          onEditSet(set);
                        }}
                      >
                        Edit
                      </button>
                      {!set.isStarter ? (
                        <button
                          type="button"
                          className="blk-btn blk-btn--sm blk-btn--red"
                          onClick={() => {
                            soundEngine.playClick();
                            setPendingDelete(set);
                          }}
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ModalDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Set?"
        footer={
          <>
            <button
              type="button"
              className="blk-btn blk-btn--neutral"
              autoFocus
              onClick={() => setPendingDelete(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="blk-btn blk-btn--red"
              onClick={() => {
                if (pendingDelete) {
                  onDeleteSet(pendingDelete.id);
                  setPendingDelete(null);
                }
              }}
            >
              Delete Set
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem' }}>
          Are you sure you want to delete <strong>{pendingDelete?.title}</strong>? This can&rsquo;t be undone.
        </p>
      </ModalDialog>
    </div>
  );
}
